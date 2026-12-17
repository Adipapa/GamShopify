-- Keep invoice ledger service-role-only and index its foreign-key lookups.
create index if not exists subscription_invoices_subscription_id_idx
  on public.subscription_invoices(subscription_id);
create index if not exists subscription_invoices_plan_code_idx
  on public.subscription_invoices(plan_code);

-- The trial provisioner is trigger-only; it must not be callable as a public RPC.
revoke all on function public.provision_new_user_trial() from public, anon, authenticated;
