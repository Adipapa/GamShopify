-- Keep first-time payout setup immediate, while preserving the 48-hour hold
-- only for an existing Wave number replaced by another Wave number.
-- During the hold, any already-started checkout must retain its old destination.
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
