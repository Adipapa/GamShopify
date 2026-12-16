-- Vendora checkout reliability and Modem Pay multi-merchant payment support.
create extension if not exists pgcrypto;

alter table public.payment_connections drop constraint if exists payment_connections_provider_check;
update public.payment_connections set provider = 'modem_pay' where provider = 'wave';
alter table public.payment_connections add constraint payment_connections_provider_check check (provider = 'modem_pay');
alter table public.payments alter column provider set default 'modem_pay';
alter table public.payments add column if not exists payment_link text;

-- Fix order-number generation without requiring pgcrypto on the function search path.
-- Preserve customer-selected size in order item snapshots and validate it server-side.
create or replace function public.create_public_order(
  p_store_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_fulfillment_method text,
  p_items jsonb
) returns table(order_id uuid, order_number text, order_total numeric)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_store public.stores%rowtype;
  v_customer_id uuid;
  v_order_id uuid := gen_random_uuid();
  v_order_number text;
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_size text;
  v_subtotal numeric(14,2) := 0;
  v_lines jsonb := '[]'::jsonb;
  v_line numeric(14,2);
begin
  v_order_number := 'VD-' || upper(substr(replace(v_order_id::text,'-',''),1,12));
  if length(trim(p_customer_name)) < 2 or length(trim(p_customer_phone)) < 6 then
    raise exception 'Please provide a valid name and phone number';
  end if;
  if p_fulfillment_method not in ('delivery','pickup') then raise exception 'Invalid fulfilment method'; end if;
  if p_fulfillment_method = 'delivery' and length(trim(coalesce(p_delivery_address,''))) < 3 then
    raise exception 'Delivery address is required';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Invalid cart';
  end if;
  select * into v_store from public.stores where id = p_store_id and status = 'published';
  if not found then raise exception 'Store is not accepting orders'; end if;
  insert into public.customers(owner_id,store_id,name,phone)
  values(v_store.owner_id,v_store.id,trim(p_customer_name),trim(p_customer_phone))
  returning id into v_customer_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::integer;
    v_size := nullif(trim(coalesce(v_item->>'size','')),'');
    if v_qty < 1 or v_qty > 30 then raise exception 'Invalid product quantity'; end if;
    select * into v_product from public.products
      where id = (v_item->>'productId')::uuid and store_id = v_store.id and is_active = true
      for update;
    if not found then raise exception 'A product is no longer available'; end if;
    if jsonb_typeof(v_product.attributes->'sizes') = 'array' then
      if jsonb_array_length(v_product.attributes->'sizes') > 0 then
        if v_size is null or not (v_product.attributes->'sizes' @> to_jsonb(v_size)) then
          raise exception 'Please select a valid size for %', v_product.name;
        end if;
      elsif v_size is not null then
        raise exception 'This product does not have size options';
      end if;
    elsif v_size is not null then
      raise exception 'This product does not have size options';
    end if;
    if v_product.track_inventory and v_product.stock_quantity < v_qty then
      raise exception 'Not enough stock for %', v_product.name;
    end if;
    v_line := v_product.price * v_qty;
    v_subtotal := v_subtotal + v_line;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'product_id',v_product.id,
      'product_name',case when v_size is null then v_product.name else v_product.name || ' — Size: ' || v_size end,
      'quantity',v_qty,'unit_price',v_product.price,'line_total',v_line
    ));
    if v_product.track_inventory then
      update public.products set stock_quantity = stock_quantity - v_qty where id = v_product.id;
    end if;
  end loop;

  insert into public.orders(
    id,owner_id,store_id,customer_id,order_number,customer_name,customer_phone,
    delivery_address,fulfillment_method,subtotal,delivery_fee,total,currency,status,payment_status
  ) values (
    v_order_id,v_store.owner_id,v_store.id,v_customer_id,v_order_number,trim(p_customer_name),trim(p_customer_phone),
    nullif(trim(coalesce(p_delivery_address,'')),''),p_fulfillment_method,v_subtotal,0,v_subtotal,v_store.currency,'pending','unpaid'
  );
  insert into public.order_items(order_id,product_id,product_name,quantity,unit_price,line_total)
  select v_order_id,(x->>'product_id')::uuid,x->>'product_name',(x->>'quantity')::integer,
         (x->>'unit_price')::numeric,(x->>'line_total')::numeric
  from jsonb_array_elements(v_lines) x;
  return query select v_order_id,v_order_number,v_subtotal;
end;
$$;
revoke all on function public.create_public_order(uuid,text,text,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.create_public_order(uuid,text,text,text,text,jsonb) to service_role;
