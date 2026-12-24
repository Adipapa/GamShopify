-- Correct the order-status transition validator: the previous ELSE branch
-- rejected valid transitions such as pending -> confirmed.
create or replace function public.update_order_status_with_inventory(
  p_order_id uuid,
  p_status public.order_status,
  p_cancellation_reason text default null
) returns void
language plpgsql
set search_path to 'public'
as $function$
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

  -- Only cancellation is permitted before payment. Fulfilment must follow
  -- the expected sequence and respect delivery versus customer collection.
  if p_status <> 'cancelled' and p_status is distinct from v_order.status then
    if v_order.payment_status::text <> 'paid' then
      raise exception 'Payment must be confirmed before processing this order';
    end if;

    if v_order.status::text = 'pending' then
      if p_status::text <> 'confirmed' then
        raise exception 'Confirm the order before processing it';
      end if;
    elsif v_order.status::text = 'confirmed' then
      if p_status::text <> 'processing' then
        raise exception 'Start processing before marking the order ready';
      end if;
    elsif v_order.status::text = 'processing' then
      if p_status::text <> 'ready' then
        raise exception 'Mark the order ready after processing';
      end if;
    elsif v_order.status::text = 'ready' then
      if v_order.fulfillment_method::text = 'pickup' and p_status::text <> 'completed' then
        raise exception 'Pickup orders should be completed when collected';
      elsif v_order.fulfillment_method::text <> 'pickup' and p_status::text <> 'out_for_delivery' then
        raise exception 'Dispatch delivery orders before completing them';
      end if;
    elsif v_order.status::text = 'out_for_delivery' then
      if p_status::text <> 'completed' then
        raise exception 'Mark the delivery completed when the customer receives it';
      end if;
    else
      raise exception 'This order status transition is not allowed';
    end if;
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
$function$;
