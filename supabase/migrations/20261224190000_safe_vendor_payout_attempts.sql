-- Preserve every Modem Pay transfer attempt and reserve retries transactionally.
create table if not exists public.vendor_payout_attempts (
  id uuid primary key default gen_random_uuid(),
  payout_id uuid not null references public.vendor_payouts(id) on delete restrict,
  attempt_number integer not null check (attempt_number > 0),
  idempotency_key text not null unique,
  external_reference text not null unique,
  provider_reference text unique,
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null default 'GMD',
  network text not null,
  account_number_last4 text,
  status text not null default 'initiating'
    check (status in ('initiating','pending','completed','failed','pending_review','queued')),
  provider_payload jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (payout_id, attempt_number)
);

create index if not exists vendor_payout_attempts_status_created_idx
  on public.vendor_payout_attempts(status, created_at desc);

alter table public.vendor_payout_attempts enable row level security;
revoke all on public.vendor_payout_attempts from anon, authenticated;
grant all on public.vendor_payout_attempts to service_role;

-- Backfill the existing single payout record as its first attempt.
insert into public.vendor_payout_attempts (
  payout_id, attempt_number, idempotency_key, external_reference,
  provider_reference, amount, currency, network, account_number_last4,
  status, provider_payload, error_message, created_at, updated_at, completed_at
)
select
  p.id, 1, p.idempotency_key, p.idempotency_key,
  p.provider_reference, p.amount, p.currency, p.network, p.account_number_last4,
  case when p.status = 'held_minimum' then 'failed' else p.status end,
  p.provider_payload, p.error_message, p.created_at, p.updated_at, p.paid_at
from public.vendor_payouts p
where not exists (
  select 1 from public.vendor_payout_attempts a where a.payout_id = p.id
)
on conflict do nothing;

create or replace function public.reserve_vendor_payout_attempt(
  p_order_id uuid,
  p_owner_id uuid,
  p_store_id uuid,
  p_amount numeric,
  p_currency text,
  p_network text,
  p_account_number_last4 text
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
    account_number_last4, idempotency_key, status
  ) values (
    p_order_id, p_owner_id, p_store_id, p_amount, coalesce(nullif(p_currency,''),'GMD'),
    p_network, p_account_number_last4,
    'vendora-order-' || p_order_id::text, 'initiating'
  ) on conflict (order_id) do nothing;

  select * into v_payout
  from public.vendor_payouts
  where order_id = p_order_id
  for update;

  if not found then
    raise exception 'Vendor payout record could not be reserved';
  end if;

  select * into v_attempt
  from public.vendor_payout_attempts
  where vendor_payout_attempts.payout_id = v_payout.id
  order by vendor_payout_attempts.attempt_number desc
  limit 1
  for update;

  if v_payout.status in ('completed','pending','pending_review','queued','held_minimum') then
    return query select v_payout.id, v_attempt.id, v_attempt.attempt_number,
      coalesce(v_attempt.idempotency_key, v_payout.idempotency_key),
      v_payout.status, false;
    return;
  end if;

  if found and v_attempt.status in ('pending','pending_review','queued','completed') then
    return query select v_payout.id, v_attempt.id, v_attempt.attempt_number,
      v_attempt.idempotency_key, v_attempt.status, false;
    return;
  end if;

  if found and v_attempt.status = 'initiating' then
    -- The previous HTTP result may have been lost. Re-send only with the same key.
    return query select v_payout.id, v_attempt.id, v_attempt.attempt_number,
      v_attempt.idempotency_key, v_attempt.status, true;
    return;
  end if;

  if found and v_attempt.status <> 'failed' then
    raise exception 'Payout attempt is not in a retryable state';
  end if;

  select coalesce(max(a.attempt_number), 0) + 1 into v_number
  from public.vendor_payout_attempts a
  where a.payout_id = v_payout.id;

  if v_number = 1 then
    v_key := v_payout.idempotency_key;
  else
    v_key := 'vendora-order-' || p_order_id::text || '-attempt-' || v_number::text;
  end if;
  v_external := 'vendora-' || replace(p_order_id::text, '-', '') || '-a' || v_number::text;

  insert into public.vendor_payout_attempts (
    payout_id, attempt_number, idempotency_key, external_reference,
    amount, currency, network, account_number_last4, status
  ) values (
    v_payout.id, v_number, v_key, v_external,
    p_amount, coalesce(nullif(p_currency,''),'GMD'), p_network, p_account_number_last4, 'initiating'
  ) returning * into v_attempt;

  update public.vendor_payouts set
    amount = p_amount,
    currency = coalesce(nullif(p_currency,''),'GMD'),
    network = p_network,
    account_number_last4 = p_account_number_last4,
    idempotency_key = v_key,
    provider_reference = null,
    status = 'initiating',
    provider_payload = null,
    error_message = null,
    paid_at = null,
    updated_at = now()
  where id = v_payout.id;

  return query select v_payout.id, v_attempt.id, v_attempt.attempt_number,
    v_attempt.idempotency_key, v_attempt.status, true;
end;
$$;

revoke all on function public.reserve_vendor_payout_attempt(uuid,uuid,uuid,numeric,text,text,text) from public, anon, authenticated;
grant execute on function public.reserve_vendor_payout_attempt(uuid,uuid,uuid,numeric,text,text,text) to service_role;
