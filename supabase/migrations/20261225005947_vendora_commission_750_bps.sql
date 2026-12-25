-- Move new Vendora commissions to 7.5% (750 bps).
-- Existing paid orders and their historical commission amounts are intentionally unchanged.
alter table public.payments alter column platform_fee_bps set default 750;

update public.payment_connections
set metadata = jsonb_set(coalesce(metadata, '{}'::jsonb), '{vendora_commission_bps}', '750'::jsonb, true)
where provider = 'modem_pay';

-- Reconcile Modem Pay rounding and vendor-paid commission while preserving
-- delayed-webhook and linked-order safeguards. Existing orders remain on the
-- customer-paid model; new checkout sessions explicitly mark commissionPayer=vendor.
alter table public.orders add column if not exists commission_payer text not null default 'customer';
alter table public.orders drop constraint if exists orders_commission_payer_check;
alter table public.orders add constraint orders_commission_payer_check check (commission_payer in ('customer','vendor'));
create or replace function public.finalize_paid_checkout_session(
  p_session_id uuid, p_payment_intent_id text, p_amount numeric, p_currency text,
  p_event_id text, p_provider_payload jsonb
) returns jsonb
language plpgsql security definer set search_path = extensions, public
as $$
declare
  v_session public.checkout_sessions%rowtype;
  v_order public.orders%rowtype;
  v_result record;
  v_token text;
  v_data jsonb;
  v_item_count integer;
  v_order_item_count integer;
  v_existing_payment public.payments%rowtype;
  v_expected_provider_amount numeric;
  v_rounding_remainder numeric;
  v_commission_payer text;
begin
  select * into v_session from public.checkout_sessions where id=p_session_id for update;
  if not found then raise exception 'Checkout session not found'; end if;
  if v_session.status='paid' then
    return jsonb_build_object('already_paid',true,'order_id',v_session.order_id,'tracking_token',v_session.tracking_token);
  end if;
  if v_session.status<>'pending' then raise exception 'Checkout session is not payable'; end if;
  if v_session.provider_reference is distinct from p_payment_intent_id then raise exception 'Payment intent does not match checkout session'; end if;

  -- Modem Pay rounds GMD charges up to the next whole dalasi. Do not impose
  -- local expiry here: a provider-confirmed delayed webhook remains payable.
  v_expected_provider_amount := case
    when upper(v_session.currency) = 'GMD' then ceil(v_session.total)
    else round(v_session.total, 2)
  end;
  if round(p_amount::numeric,2)<>round(v_expected_provider_amount,2) then
    raise exception 'Payment amount mismatch';
  end if;
  if upper(coalesce(p_currency,''))<>upper(v_session.currency) then
    raise exception 'Payment currency mismatch';
  end if;

  v_rounding_remainder := greatest(0, p_amount - v_session.total);
  v_data:=v_session.checkout_data;
  v_commission_payer:=case when v_data->>'commissionPayer'='vendor' then 'vendor' else 'customer' end;
  v_token:=encode(gen_random_bytes(32),'hex');

  -- Preserve reconciliation of an order created before the provider callback.
  if v_session.order_id is not null then
    select * into v_order from public.orders where id=v_session.order_id for update;
    if not found then raise exception 'Linked order not found'; end if;
    if v_order.owner_id is distinct from v_session.owner_id
      or v_order.store_id is distinct from v_session.store_id
      or lower(trim(v_order.customer_name))<>lower(trim(v_data->>'customerName'))
      or regexp_replace(coalesce(v_order.customer_phone,''),'[^0-9]','','g')
         <> regexp_replace(coalesce(v_data->>'customerPhone',''),'[^0-9]','','g')
      or v_order.fulfillment_method is distinct from v_data->>'fulfillmentMethod'
      or round(v_order.subtotal,2)<>round(v_session.subtotal,2)
      or round(v_order.delivery_fee,2)<>round(v_session.delivery_fee,2)
      or round(v_order.online_transaction_fee,2)<>round(v_session.online_transaction_fee,2)
      or round(v_order.total,2)<>round(v_session.total,2)
      or upper(v_order.currency)<>upper(v_session.currency)
      or v_order.payment_status='paid'
    then raise exception 'Linked order does not match checkout session or is already paid'; end if;

    select count(*) into v_item_count from jsonb_array_elements(coalesce(v_data->'items','[]'::jsonb));
    select count(*) into v_order_item_count from public.order_items where order_id=v_order.id;
    if v_item_count=0 or v_item_count<>v_order_item_count then
      raise exception 'Linked order items do not match checkout session'; end if;
    if exists (
      select 1 from jsonb_array_elements(coalesce(v_data->'items','[]'::jsonb)) as ci(item)
      where not exists (
        select 1 from public.order_items oi
        where oi.order_id=v_order.id and oi.product_id=nullif(ci.item->>'productId','')::uuid
          and oi.quantity=(ci.item->>'quantity')::integer
          and coalesce(oi.variant_size,'')=coalesce(nullif(ci.item->>'size',''),'')
          and coalesce(oi.variant_color,'')=coalesce(nullif(ci.item->>'color',''),'')
      )
    ) then raise exception 'Linked order items do not match checkout session'; end if;

    update public.orders
    set delivery_zone_id=nullif(v_data->>'deliveryZoneId','')::uuid,
        commission_payer=v_commission_payer,
        tracking_token=coalesce(tracking_token,v_token),payment_status='paid',updated_at=now()
    where id=v_order.id returning * into v_order;

    select * into v_existing_payment from public.payments
    where order_id=v_order.id and provider='modem_pay'
    order by created_at desc limit 1 for update;

    if found then
      if round(v_existing_payment.amount,2)<>round(v_session.total,2)
        or upper(v_existing_payment.currency)<>upper(v_session.currency)
      then raise exception 'Existing payment record does not match checkout session'; end if;
      update public.payments
      set provider_reference=p_payment_intent_id,amount=p_amount,currency=v_session.currency,
          status='paid',paid_at=now(),payment_link=coalesce(v_session.payment_link,payment_link),
          platform_fee_bps=750,platform_fee_amount=v_session.online_transaction_fee,
          vendora_net_commission_amount=v_session.online_transaction_fee,
          merchant_net_amount=case when v_commission_payer='vendor' then greatest(0,v_session.subtotal-v_session.online_transaction_fee)+v_session.delivery_fee+v_rounding_remainder else v_session.subtotal+v_session.delivery_fee+v_rounding_remainder end
      where id=v_existing_payment.id;
    else
      insert into public.payments(owner_id,store_id,order_id,provider,provider_reference,amount,currency,status,paid_at,
        payment_link,platform_fee_bps,platform_fee_amount,vendora_net_commission_amount,merchant_net_amount)
      values(v_session.owner_id,v_session.store_id,v_order.id,'modem_pay',p_payment_intent_id,p_amount,
        v_session.currency,'paid',now(),v_session.payment_link,750,v_session.online_transaction_fee,
        v_session.online_transaction_fee,case when v_commission_payer='vendor' then greatest(0,v_session.subtotal-v_session.online_transaction_fee)+v_session.delivery_fee+v_rounding_remainder else v_session.subtotal+v_session.delivery_fee+v_rounding_remainder end);
    end if;

    update public.checkout_sessions
    set status='paid',tracking_token=coalesce(v_order.tracking_token,v_token),
        provider_event_id=p_event_id,provider_payload=p_provider_payload,paid_at=now(),updated_at=now()
    where id=v_session.id;
    return jsonb_build_object('already_paid',false,'order_id',v_order.id,'order_number',v_order.order_number,
      'tracking_token',coalesce(v_order.tracking_token,v_token),'owner_id',v_session.owner_id,
      'store_id',v_session.store_id,'customer_name',v_order.customer_name,'total',v_session.total,
      'reused_existing_order',true);
  end if;

  select * into v_result from public.create_public_order(
    v_session.store_id,v_data->>'customerName',v_data->>'customerPhone',
    coalesce(v_data->>'address',''),v_data->>'fulfillmentMethod',v_data->'items'
  );
  update public.orders
  set delivery_zone_id=nullif(v_data->>'deliveryZoneId','')::uuid,
      delivery_fee=v_session.delivery_fee,online_transaction_fee=v_session.online_transaction_fee,
      total=v_session.total,commission_payer=v_commission_payer,tracking_token=v_token,payment_status='paid',updated_at=now()
  where id=v_result.order_id returning * into v_order;

  insert into public.payments(owner_id,store_id,order_id,provider,provider_reference,amount,currency,status,paid_at,
    payment_link,platform_fee_bps,platform_fee_amount,vendora_net_commission_amount,merchant_net_amount)
  values(v_session.owner_id,v_session.store_id,v_result.order_id,'modem_pay',p_payment_intent_id,
    p_amount,v_session.currency,'paid',now(),v_session.payment_link,750,
    v_session.online_transaction_fee,v_session.online_transaction_fee,
    case when v_commission_payer='vendor' then greatest(0,v_session.subtotal-v_session.online_transaction_fee)+v_session.delivery_fee+v_rounding_remainder else v_session.subtotal+v_session.delivery_fee+v_rounding_remainder end);

  update public.checkout_sessions
  set status='paid',order_id=v_result.order_id,tracking_token=v_token,
      provider_event_id=p_event_id,provider_payload=p_provider_payload,paid_at=now(),updated_at=now()
  where id=v_session.id;
  return jsonb_build_object('already_paid',false,'order_id',v_result.order_id,'order_number',v_result.order_number,
    'tracking_token',v_token,'owner_id',v_session.owner_id,'store_id',v_session.store_id,
    'customer_name',v_data->>'customerName','total',v_session.total,'reused_existing_order',false);
end;
$$;

revoke all on function public.finalize_paid_checkout_session(uuid,text,numeric,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.finalize_paid_checkout_session(uuid,text,numeric,text,text,jsonb) to service_role;
