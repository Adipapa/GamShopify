-- Merchants may read their own invoices; all writes remain server-side only.
grant select on table public.subscription_invoices to authenticated;
drop policy if exists subscription_invoices_owner_read on public.subscription_invoices;
create policy subscription_invoices_owner_read
  on public.subscription_invoices
  for select
  to authenticated
  using ((select auth.uid()) = owner_id);
