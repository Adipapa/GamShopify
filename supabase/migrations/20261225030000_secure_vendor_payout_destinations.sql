-- Protect vendor payouts from payout-wallet takeover and post-order destination changes.
-- Capture the payout wallet at order creation in a service-role-only table.
create table if not exists public.order_payout_destinations (
  order_id uuid primary key references public.orders(id) on delete restrict,
  owner_id uuid not null,
  store_id uuid not null,
  network text not null check (network in ('1001','1002')),
  account_number text not null,
  beneficiary_name text not null,
  captured_at timestamptz not null default now()
);
alter table public.order_payout_destinations enable row level security;
revoke all on public.order_payout_destinations from anon, authenticated;
grant all on public.order_payout_destinations to service_role;

create table if not exists public.payout_destination_audit (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  store_id uuid not null,
  changed_by uuid not null,
  old_network text,
  old_account_last4 text,
  new_network text not null,
  new_account_last4 text not null,
  changed_at timestamptz not null default now(),
  available_at timestamptz not null,
  change_source text not null default 'vendor_settings'
);
alter table public.payout_destination_audit enable row level security;
revoke all on public.payout_destination_audit from anon, authenticated;
grant all on public.payout_destination_audit to service_role;

alter table public.vendor_payouts
  add column if not exists payout_account_number text,
  add column if not exists payout_beneficiary_name text;

alter table public.vendor_payouts drop constraint if exists vendor_payouts_status_check;
alter table public.vendor_payouts add constraint vendor_payouts_status_check
  check (status in ('initiating','awaiting_balance','destination_review','pending','completed','failed','pending_review','queued','held_minimum'));

-- Existing paid orders predate immutable snapshots. Do not guess their destination:
-- move every unpaid/failed legacy allocation into the admin manual-review queue.
update public.vendor_payouts
set status='destination_review',
    error_message='Legacy payout has no immutable destination snapshot. Verify the intended wallet and payment history manually before retrying.',
    updated_at=now()
where status <> 'completed'
  and payout_account_number is null;

insert into public.vendor_payouts(
  order_id,owner_id,store_id,amount,currency,network,account_number_last4,
  idempotency_key,status,error_message
)
select
  o.id,o.owner_id,o.store_id,
  greatest(0,round((
    coalesce(o.subtotal,0)+coalesce(o.delivery_fee,0)
    +greatest(0,coalesce(p.amount,o.total)-coalesce(o.total,0))
    -case when o.commission_payer='vendor' then coalesce(o.online_transaction_fee,0) else 0 end
  )*100)/100),
  coalesce(o.currency,'GMD'),'unknown',null,
  'vendora-order-'||o.id::text,'destination_review',
  'Legacy paid order has no immutable payout destination snapshot. Verify the intended wallet and payment history manually before paying.'
from public.orders o
left join lateral (
  select amount from public.payments
  where order_id=o.id and provider='modem_pay' and status='paid'
  order by paid_at desc nulls last limit 1
) p on true
where o.payment_status='paid'
  and o.status <> 'cancelled'
  and not exists(select 1 from public.vendor_payouts vp where vp.order_id=o.id)
on conflict (order_id) do nothing;

-- Every new order gets an immutable destination snapshot. A recently changed wallet
-- cannot be used for new orders until the 48-hour security hold expires.
create or replace function public.capture_order_payout_destination()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_connection public.payment_connections%rowtype;
  v_metadata jsonb;
  v_available_at timestamptz;
  v_account text;
  v_network text;
  v_beneficiary text;
begin
  select * into v_connection
  from public.payment_connections
  where store_id = new.store_id
    and owner_id = new.owner_id
    and provider = 'modem_pay'
  limit 1;

  if not found or v_connection.status <> 'connected' then
    raise exception 'Vendor payout destination is not configured';
  end if;

  v_metadata := coalesce(v_connection.metadata, '{}'::jsonb);
  v_available_at := nullif(v_metadata->>'payout_available_at','')::timestamptz;
  if v_available_at is not null and v_available_at > now() then
    raise exception 'Vendor payout destination is under a security hold until %', v_available_at;
  end if;

  if v_available_at is not null and v_available_at > now() then
    -- A payment intent may have been created just before the wallet changed.
    -- During the hold, preserve that in-flight order on the previous wallet.
    v_account := coalesce(v_metadata->>'previous_payout_account_number','');
    v_network := coalesce(v_metadata->>'previous_settlement_network_code','');
    v_beneficiary := coalesce(v_metadata->>'previous_payout_beneficiary_name','Vendora merchant');
  else
    v_account := coalesce(v_metadata->>'payout_account_number','');
    v_network := coalesce(v_metadata->>'settlement_network_code','');
    v_beneficiary := coalesce(v_metadata->>'payout_beneficiary_name','Vendora merchant');
  end if;
  if v_account = '' or v_network not in ('1001','1002') then
    raise exception 'Vendor payout destination is incomplete';
  end if;

  insert into public.order_payout_destinations(order_id,owner_id,store_id,network,account_number,beneficiary_name)
  values (new.id,new.owner_id,new.store_id,v_network,v_account,v_beneficiary)
  on conflict (order_id) do nothing;
  return new;
end;
$$;

revoke all on function public.capture_order_payout_destination() from public, anon, authenticated;

drop trigger if exists capture_order_payout_destination on public.orders;
create trigger capture_order_payout_destination
before insert on public.orders
for each row execute function public.capture_order_payout_destination();

-- Extend the reservation RPC to persist the immutable destination on the payout record.
drop function if exists public.reserve_vendor_payout_attempt(uuid,uuid,uuid,numeric,text,text,text);
create or replace function public.reserve_vendor_payout_attempt(
  p_order_id uuid,
  p_owner_id uuid,
  p_store_id uuid,
  p_amount numeric,
  p_currency text,
  p_network text,
  p_account_number_last4 text,
  p_account_number text,
  p_beneficiary_name text
)
returns table (
  payout_id uuid,
  attempt_id uuid,
  attempt_number integer,
  idempotency_key text,
  payout_status text,
  should_send boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_payout public.vendor_payouts%rowtype;
  v_attempt public.vendor_payout_attempts%rowtype;
  v_number integer;
  v_key text;
  v_external text;
begin
  insert into public.vendor_payouts (
    order_id, owner_id, store_id, amount, currency, network,
    account_number_last4, payout_account_number, payout_beneficiary_name,
    idempotency_key, status
  ) values (
    p_order_id, p_owner_id, p_store_id, p_amount, coalesce(nullif(p_currency,''),'GMD'),
    p_network, p_account_number_last4, p_account_number, p_beneficiary_name,
    'vendora-order-' || p_order_id::text, 'initiating'
  ) on conflict (order_id) do nothing;

  select * into v_payout from public.vendor_payouts
  where order_id = p_order_id for update;
  if not found then raise exception 'Vendor payout record could not be reserved'; end if;

  -- Legacy payout records without a saved destination must never fall back to
  -- the vendor's current settings. They require manual review.
  if coalesce(v_payout.payout_account_number,'') = '' then
    update public.vendor_payouts set status='destination_review',
      error_message='No immutable payout destination snapshot exists for this order. Manual verification is required.',
      updated_at=now()
    where id=v_payout.id;
    return query select v_payout.id, null::uuid, 0, v_payout.idempotency_key, 'destination_review'::text, false;
    return;
  end if;

  select * into v_attempt from public.vendor_payout_attempts
  where vendor_payout_attempts.payout_id = v_payout.id
  order by vendor_payout_attempts.attempt_number desc limit 1 for update;

  if v_payout.status in ('completed','pending','pending_review','queued','held_minimum','destination_review') then
    return query select v_payout.id, v_attempt.id, v_attempt.attempt_number,
      coalesce(v_attempt.idempotency_key,v_payout.idempotency_key),v_payout.status,false;
    return;
  end if;
  if found and v_attempt.status in ('pending','pending_review','queued','completed') then
    return query select v_payout.id,v_attempt.id,v_attempt.attempt_number,v_attempt.idempotency_key,v_attempt.status,false;
    return;
  end if;
  if found and v_attempt.status='awaiting_balance' then
    return query select v_payout.id,v_attempt.id,v_attempt.attempt_number,v_attempt.idempotency_key,v_attempt.status,true;
    return;
  end if;
  if found and v_attempt.status='initiating' then
    return query select v_payout.id,v_attempt.id,v_attempt.attempt_number,v_attempt.idempotency_key,v_attempt.status,true;
    return;
  end if;
  if found and v_attempt.status <> 'failed' then raise exception 'Payout attempt is not in a retryable state'; end if;

  select coalesce(max(a.attempt_number),0)+1 into v_number
  from public.vendor_payout_attempts a where a.payout_id=v_payout.id;
  if v_number=1 then v_key:=v_payout.idempotency_key;
  else v_key:='vendora-order-'||p_order_id::text||'-attempt-'||v_number::text; end if;
  v_external:='vendora-'||replace(p_order_id::text,'-','')||'-a'||v_number::text;

  insert into public.vendor_payout_attempts(
    payout_id,attempt_number,idempotency_key,external_reference,amount,currency,network,account_number_last4,status
  ) values (
    v_payout.id,v_number,v_key,v_external,p_amount,coalesce(nullif(p_currency,''),'GMD'),
    v_payout.network,v_payout.account_number_last4,'initiating'
  ) returning * into v_attempt;

  update public.vendor_payouts set
    amount=p_amount,currency=coalesce(nullif(p_currency,''),'GMD'),
    idempotency_key=v_key,provider_reference=null,status='initiating',
    provider_payload=null,error_message=null,paid_at=null,updated_at=now()
  where id=v_payout.id;

  return query select v_payout.id,v_attempt.id,v_attempt.attempt_number,v_attempt.idempotency_key,v_attempt.status,true;
end;
$$;
revoke all on function public.reserve_vendor_payout_attempt(uuid,uuid,uuid,numeric,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.reserve_vendor_payout_attempt(uuid,uuid,uuid,numeric,text,text,text,text,text) to service_role;
