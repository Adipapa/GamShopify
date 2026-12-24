-- Reconcile Modem Pay's GMD whole-dalasi rounding without losing the merchant's rounding remainder.
-- Keep the storefront/order total at the exact displayed amount; record the provider-settled
-- amount separately in payments.amount and pass the rounding remainder to the vendor payout.
create or replace function public.finalize_paid_checkout_session(
  p_session_id uuid,
  p_payment_intent_id text,
  p_amount numeric,
  p_currency text,
  p_event_id text,
  p_provider_payload jsonb
) returns jsonb
language plpgsql
security definer
set search_path = extensions, public
as $$
declare
  v_session public.checkout_sessions%rowtype;
  v_result record;
  v_token text;
  v_data jsonb;
  v_expected_provider_amount numeric;
  v_rounding_remainder numeric;
begin
  select * into v_session
  from public.checkout_sessions
  where id = p_session_id
  for update;

  if not found then raise exception 'Checkout session not found'; end if;

  if v_session.status = 'paid' then
    return jsonb_build_object('already_paid', true, 'order_id', v_session.order_id, 'tracking_token', v_session.tracking_token);
  end if;

  if v_session.status <> 'pending' then raise exception 'Checkout session is not payable'; end if;

  if v_session.expires_at < now() then
    update public.checkout_sessions set status = 'expired', updated_at = now() where id = v_session.id;
    raise exception 'Checkout session expired';
  end if;

  if v_session.provider_reference is distinct from p_payment_intent_id then
    raise exception 'Payment intent does not match checkout session';
  end if;

  v_expected_provider_amount := case
    when upper(v_session.currency) = 'GMD' then ceil(v_session.total)
    else round(v_session.total, 2)
  end;
  if round(p_amount::numeric, 2) <> round(v_expected_provider_amount, 2) then
    raise exception 'Payment amount mismatch';
  end if;

  if upper(coalesce(p_currency, '')) <> upper(v_session.currency) then
    raise exception 'Payment currency mismatch';
  end if;

  v_rounding_remainder := greatest(0, p_amount - v_session.total);
  v_data := v_session.checkout_data;

  select * into v_result
  from public.create_public_order(
    v_session.store_id,
    v_data->>'customerName',
    v_data->>'customerPhone',
    coalesce(v_data->>'address', ''),
    v_data->>'fulfillmentMethod',
    v_data->'items'
  );

  v_token := encode(gen_random_bytes(32), 'hex');

  update public.orders
  set
    delivery_zone_id = nullif(v_data->>'deliveryZoneId', '')::uuid,
    delivery_fee = v_session.delivery_fee,
    online_transaction_fee = v_session.online_transaction_fee,
    total = v_session.total,
    tracking_token = v_token,
    payment_status = 'paid',
    updated_at = now()
  where id = v_result.order_id;

  insert into public.payments(
    owner_id, store_id, order_id, provider, provider_reference, amount, currency,
    status, paid_at, payment_link, platform_fee_bps, platform_fee_amount,
    vendora_net_commission_amount, merchant_net_amount
  ) values (
    v_session.owner_id, v_session.store_id, v_result.order_id, 'modem_pay',
    p_payment_intent_id, p_amount, v_session.currency, 'paid', now(),
    v_session.payment_link, 175, v_session.online_transaction_fee,
    v_session.online_transaction_fee,
    v_session.subtotal + v_session.delivery_fee + v_rounding_remainder
  );

  update public.checkout_sessions
  set
    status = 'paid',
    order_id = v_result.order_id,
    tracking_token = v_token,
    provider_event_id = p_event_id,
    provider_payload = p_provider_payload,
    paid_at = now(),
    updated_at = now()
  where id = v_session.id;

  return jsonb_build_object(
    'already_paid', false,
    'order_id', v_result.order_id,
    'order_number', v_result.order_number,
    'tracking_token', v_token,
    'owner_id', v_session.owner_id,
    'store_id', v_session.store_id,
    'customer_name', v_data->>'customerName',
    'total', v_session.total
  );
end;
$$;

revoke all on function public.finalize_paid_checkout_session(uuid, text, numeric, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.finalize_paid_checkout_session(uuid, text, numeric, text, text, jsonb)
  to service_role;
