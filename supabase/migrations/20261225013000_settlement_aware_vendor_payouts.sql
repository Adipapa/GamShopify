-- Queue paid vendor payouts until Modem Pay has enough settled payout balance.
alter table public.vendor_payouts drop constraint if exists vendor_payouts_status_check;
alter table public.vendor_payouts add constraint vendor_payouts_status_check
  check (status in ('initiating','awaiting_balance','pending','completed','failed','pending_review','queued','held_minimum'));

alter table public.vendor_payout_attempts drop constraint if exists vendor_payout_attempts_status_check;
alter table public.vendor_payout_attempts add constraint vendor_payout_attempts_status_check
  check (status in ('initiating','awaiting_balance','pending','completed','failed','pending_review','queued'));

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

  if found and v_attempt.status = 'awaiting_balance' then
    return query select v_payout.id, v_attempt.id, v_attempt.attempt_number,
      v_attempt.idempotency_key, v_attempt.status, true;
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

