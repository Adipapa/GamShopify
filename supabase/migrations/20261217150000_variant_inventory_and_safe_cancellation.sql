alter table public.order_items
  add column if not exists variant_size text,
  add column if not exists variant_color text,
  add column if not exists inventory_deducted boolean not null default false,
  add column if not exists inventory_restored_at timestamptz;
create index if not exists order_items_product_variant_idx on public.order_items(product_id, variant_size, variant_color);

create or replace function public.create_public_order(
  p_store_id uuid,p_customer_name text,p_customer_phone text,p_delivery_address text,p_fulfillment_method text,p_items jsonb
) returns table(order_id uuid,order_number text,order_total numeric)
language plpgsql security definer set search_path=public as $$
declare
  v_store public.stores%rowtype; v_customer_id uuid; v_order_id uuid:=gen_random_uuid();
  v_order_number text:='VD-'||upper(substr(encode(gen_random_bytes(8),'hex'),1,12));
  v_item jsonb; v_product public.products%rowtype; v_qty integer; v_size text; v_color text;
  v_variant_key text; v_variant_map jsonb; v_variant_stock integer; v_deducted boolean;
  v_subtotal numeric(14,2):=0; v_lines jsonb:='[]'::jsonb; v_line numeric(14,2); v_option_label text;
begin
  if length(trim(p_customer_name))<2 or length(trim(p_customer_phone))<6 then raise exception 'Please provide a valid name and phone number'; end if;
  if p_fulfillment_method not in ('delivery','pickup') then raise exception 'Invalid fulfilment method'; end if;
  if p_fulfillment_method='delivery' and length(trim(coalesce(p_delivery_address,'')))<3 then raise exception 'Delivery address is required'; end if;
  if jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>30 then raise exception 'Invalid cart'; end if;
  select * into v_store from public.stores where id=p_store_id and status='published';
  if not found then raise exception 'Store is not accepting orders'; end if;
  insert into public.customers(owner_id,store_id,name,phone) values(v_store.owner_id,v_store.id,trim(p_customer_name),trim(p_customer_phone)) returning id into v_customer_id;
  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty:=(v_item->>'quantity')::integer; v_size:=nullif(trim(coalesce(v_item->>'size','')),''); v_color:=nullif(trim(coalesce(v_item->>'color','')),'');
    v_variant_key:=coalesce(v_size,'~')||'|'||coalesce(v_color,'~');
    if v_qty<1 or v_qty>30 then raise exception 'Invalid product quantity'; end if;
    select * into v_product from public.products where id=(v_item->>'productId')::uuid and store_id=v_store.id and is_active=true for update;
    if not found then raise exception 'A product is no longer available'; end if;
    if jsonb_typeof(v_product.attributes->'sizes')='array' and jsonb_array_length(v_product.attributes->'sizes')>0 then
      if v_size is null or not(v_product.attributes->'sizes'@>to_jsonb(v_size)) then raise exception 'Please select a valid size for %',v_product.name; end if;
    elsif v_size is not null then raise exception 'This product does not have size options'; end if;
    if jsonb_typeof(v_product.attributes->'colors')='array' and jsonb_array_length(v_product.attributes->'colors')>0 then
      if v_color is null or not(v_product.attributes->'colors'@>to_jsonb(v_color)) then raise exception 'Please select a valid colour for %',v_product.name; end if;
    elsif v_color is not null then raise exception 'This product does not have colour options'; end if;
    v_deducted:=coalesce(v_product.track_inventory,true); v_variant_map:=v_product.attributes->'stockByVariant';
    if v_deducted and jsonb_typeof(v_variant_map)='object' then
      if not(v_variant_map?v_variant_key) then raise exception 'Stock has not been configured for the selected option of %',v_product.name; end if;
      v_variant_stock:=(v_variant_map->>v_variant_key)::integer;
      if v_variant_stock<v_qty then raise exception 'Not enough stock for %',v_product.name; end if;
      update public.products set stock_quantity=stock_quantity-v_qty,
        attributes=jsonb_set(attributes,array['stockByVariant',v_variant_key],to_jsonb(v_variant_stock-v_qty),true) where id=v_product.id;
    elsif v_deducted then
      if v_product.stock_quantity<v_qty then raise exception 'Not enough stock for %',v_product.name; end if;
      update public.products set stock_quantity=stock_quantity-v_qty where id=v_product.id;
    end if;
    v_line:=v_product.price*v_qty; v_subtotal:=v_subtotal+v_line;
    v_option_label:=concat_ws(' · ',case when v_size is not null then 'Size: '||v_size end,case when v_color is not null then 'Colour: '||v_color end);
    v_lines:=v_lines||jsonb_build_array(jsonb_build_object('product_id',v_product.id,'product_name',case when v_option_label='' then v_product.name else v_product.name||' — '||v_option_label end,
      'quantity',v_qty,'unit_price',v_product.price,'line_total',v_line,'variant_size',v_size,'variant_color',v_color,'inventory_deducted',v_deducted));
  end loop;
  insert into public.orders(id,owner_id,store_id,customer_id,order_number,customer_name,customer_phone,delivery_address,fulfillment_method,subtotal,delivery_fee,total,currency,status,payment_status)
  values(v_order_id,v_store.owner_id,v_store.id,v_customer_id,v_order_number,trim(p_customer_name),trim(p_customer_phone),nullif(trim(coalesce(p_delivery_address,'')),''),p_fulfillment_method,v_subtotal,0,v_subtotal,v_store.currency,'pending','unpaid');
  insert into public.order_items(order_id,product_id,product_name,quantity,unit_price,line_total,variant_size,variant_color,inventory_deducted)
  select v_order_id,(x->>'product_id')::uuid,x->>'product_name',(x->>'quantity')::integer,(x->>'unit_price')::numeric,(x->>'line_total')::numeric,
    nullif(x->>'variant_size',''),nullif(x->>'variant_color',''),coalesce((x->>'inventory_deducted')::boolean,false) from jsonb_array_elements(v_lines)x;
  return query select v_order_id,v_order_number,v_subtotal;
end; $$;
revoke all on function public.create_public_order(uuid,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_public_order(uuid,text,text,text,text,jsonb) to service_role;

create or replace function public.update_order_status_with_inventory(p_order_id uuid,p_status public.order_status)
returns void language plpgsql security invoker set search_path=public as $$
declare v_order public.orders%rowtype; v_item public.order_items%rowtype; v_variant_key text; v_variant_map jsonb; v_variant_stock integer;
begin
  select * into v_order from public.orders where id=p_order_id for update;
  if not found or v_order.owner_id<>auth.uid() then raise exception 'Order not found'; end if;
  if v_order.status='cancelled' and p_status<>'cancelled' then raise exception 'A cancelled order cannot be reopened'; end if;
  if p_status='cancelled' and v_order.status<>'cancelled' then
    for v_item in select * from public.order_items where order_id=p_order_id for update loop
      if v_item.inventory_deducted and v_item.inventory_restored_at is null and v_item.product_id is not null then
        v_variant_key:=coalesce(v_item.variant_size,'~')||'|'||coalesce(v_item.variant_color,'~');
        select attributes->'stockByVariant' into v_variant_map from public.products where id=v_item.product_id for update;
        if jsonb_typeof(v_variant_map)='object' and v_variant_map?v_variant_key then
          v_variant_stock:=(v_variant_map->>v_variant_key)::integer;
          update public.products set stock_quantity=stock_quantity+v_item.quantity,
            attributes=jsonb_set(attributes,array['stockByVariant',v_variant_key],to_jsonb(v_variant_stock+v_item.quantity),true) where id=v_item.product_id;
        else update public.products set stock_quantity=stock_quantity+v_item.quantity where id=v_item.product_id; end if;
        update public.order_items set inventory_restored_at=now() where id=v_item.id;
      end if;
    end loop;
  end if;
  update public.orders set status=p_status where id=p_order_id;
end; $$;
revoke all on function public.update_order_status_with_inventory(uuid,public.order_status) from public,anon;
grant execute on function public.update_order_status_with_inventory(uuid,public.order_status) to authenticated;