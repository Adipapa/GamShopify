-- Vendora is now commission-only: no monthly subscriptions, trials or plan gating.
-- Keep existing subscription and invoice rows for historical audit/reconciliation.
drop trigger if exists on_auth_user_created_trial on auth.users;
drop function if exists public.provision_new_user_trial();

update public.subscription_plans
set is_active = false
where is_active = true;

comment on table public.subscriptions is
  'Historical subscription records retained for audit only. Do not use for access control or feature limits.';
comment on table public.subscription_plans is
  'Retired plan catalogue. All plans are inactive; retained for historical references.';
comment on table public.subscription_invoices is
  'Historical subscription invoices retained for financial audit. No new subscription invoices should be created.';
