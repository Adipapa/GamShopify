-- Capture immutable vendor payout destinations only after the order row exists.
-- The trigger remains in the same transaction, so a failed snapshot still rolls back the order.
drop trigger if exists capture_order_payout_destination on public.orders;
create trigger capture_order_payout_destination
after insert on public.orders
for each row execute function public.capture_order_payout_destination();
