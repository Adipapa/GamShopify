-- Unpaid reservations expire even if a merchant has moved the order into a fulfilment status.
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
    where status::text not in ('cancelled','completed')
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
