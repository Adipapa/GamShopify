-- Safe stock reservations, order status audit trail and unpaid-order expiry.
alter table public.orders
  add column if not exists cancellation_reason text,
  add column if not exists cancelled_at timestamptz,
  add column if not exists reservation_expires_at timestamptz;

update public.orders
set reservation_expires_at = created_at + interval '24 hours'
where payment_status::text = 'unpaid'
  and reservation_expires_at is null
  and status::text not in ('cancelled','completed');

alter table public.orders
  alter column reservation_expires_at set default (now() + interval '24 hours');

create index if not exists orders_unpaid_reservation_expiry_idx
  on public.orders (reservation_expires_at)
  where payment_status::text = 'unpaid' and status::text = 'pending';

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  owner_id uuid not null,
  previous_status public.order_status,
  new_status public.order_status not null,
  reason text,
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists order_status_history_order_created_idx
  on public.order_status_history(order_id, created_at desc);

alter table public.order_status_history enable row level security;
drop policy if exists "Order owners can read status history" on public.order_status_history;
create policy "Order owners can read status history"
  on public.order_status_history for select to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_status_history.order_id
      and o.owner_id = (select auth.uid())
  ));
drop policy if exists "Order owners can add status history" on public.order_status_history;
create policy "Order owners can add status history"
  on public.order_status_history for insert to authenticated
  with check (
    actor_id = (select auth.uid())
    and exists (
      select 1 from public.orders o
      where o.id = order_status_history.order_id
        and o.owner_id = (select auth.uid())
    )
  );
grant select, insert on public.order_status_history to authenticated;
grant all on public.order_status_history to service_role;

create or replace function public.record_order_status_history()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history(order_id, owner_id, previous_status, new_status, reason, actor_id)
    values (new.id, new.owner_id, null, new.status, 'Order placed', auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.order_status_history(order_id, owner_id, previous_status, new_status, reason, actor_id)
    values (
      new.id,
      new.owner_id,
      old.status,
      new.status,
      case when new.status::text = 'cancelled'
        then coalesce(nullif(new.cancellation_reason,''),'Cancelled')
        else 'Status updated'
      end,
      auth.uid()
    );
  end if;
  return new;
end;
$$;

drop trigger if exists orders_record_status_history on public.orders;
create trigger orders_record_status_history
  after insert or update of status on public.orders
  for each row execute function public.record_order_status_history();

drop function if exists public.update_order_status_with_inventory(uuid, public.order_status);
create function public.update_order_status_with_inventory(
  p_order_id uuid,
  p_status public.order_status,
  p_cancellation_reason text default null
)
returns void
language plpgsql
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
  v_variant_key text;
  v_variant_map jsonb;
  v_variant_stock integer;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found or v_order.owner_id <> auth.uid() then
    raise exception 'Order not found';
  end if;
  if v_order.status = 'cancelled' and p_status <> 'cancelled' then
    raise exception 'A cancelled order cannot be reopened';
  end if;
  if p_status = 'cancelled' and v_order.status <> 'cancelled' then
    if length(trim(coalesce(p_cancellation_reason,''))) < 3 then
      raise exception 'Please provide a cancellation reason';
    end if;
    for v_item in select * from public.order_items where order_id = p_order_id for update loop
      if v_item.inventory_deducted and v_item.inventory_restored_at is null and v_item.product_id is not null then
        v_variant_key := coalesce(v_item.variant_size,'~') || '|' || coalesce(v_item.variant_color,'~');
        select attributes->'stockByVariant' into v_variant_map
        from public.products where id = v_item.product_id for update;
        if jsonb_typeof(v_variant_map) = 'object' and v_variant_map ? v_variant_key then
          v_variant_stock := (v_variant_map->>v_variant_key)::integer;
          update public.products
            set stock_quantity = stock_quantity + v_item.quantity,
                attributes = jsonb_set(attributes, array['stockByVariant',v_variant_key], to_jsonb(v_variant_stock+v_item.quantity), true)
            where id = v_item.product_id;
        else
          update public.products set stock_quantity = stock_quantity + v_item.quantity where id = v_item.product_id;
        end if;
        update public.order_items set inventory_restored_at = now() where id = v_item.id;
      end if;
    end loop;
    update public.orders
      set status = p_status,
          cancellation_reason = trim(p_cancellation_reason),
          cancelled_at = now()
      where id = p_order_id;
  else
    update public.orders set status = p_status where id = p_order_id;
  end if;
end;
$$;
revoke all on function public.update_order_status_with_inventory(uuid, public.order_status, text) from public, anon;
grant execute on function public.update_order_status_with_inventory(uuid, public.order_status, text) to authenticated;

create or replace function public.expire_unpaid_order_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item public.order_items%rowtype;
  v_variant_key text;
  v_variant_map jsonb;
  v_variant_stock integer;
  v_count integer := 0;
begin
  for v_order in
    select * from public.orders
    where status::text = 'pending'
      and payment_status::text = 'unpaid'
      and reservation_expires_at is not null
      and reservation_expires_at <= now()
    for update skip locked
  loop
    for v_item in select * from public.order_items where order_id = v_order.id for update loop
      if v_item.inventory_deducted and v_item.inventory_restored_at is null and v_item.product_id is not null then
        v_variant_key := coalesce(v_item.variant_size,'~') || '|' || coalesce(v_item.variant_color,'~');
        select attributes->'stockByVariant' into v_variant_map
        from public.products where id = v_item.product_id for update;
        if jsonb_typeof(v_variant_map) = 'object' and v_variant_map ? v_variant_key then
          v_variant_stock := (v_variant_map->>v_variant_key)::integer;
          update public.products
            set stock_quantity = stock_quantity + v_item.quantity,
                attributes = jsonb_set(attributes, array['stockByVariant',v_variant_key], to_jsonb(v_variant_stock+v_item.quantity), true)
            where id = v_item.product_id;
        else
          update public.products set stock_quantity = stock_quantity + v_item.quantity where id = v_item.product_id;
        end if;
        update public.order_items set inventory_restored_at = now() where id = v_item.id;
      end if;
    end loop;
    update public.orders
      set status = 'cancelled',
          cancellation_reason = 'Automatically cancelled: payment was not received within 24 hours.',
          cancelled_at = now()
      where id = v_order.id;
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.expire_unpaid_order_reservations() from public, anon, authenticated;
grant execute on function public.expire_unpaid_order_reservations() to service_role;
