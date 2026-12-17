-- Vendora subscription billing ledger and lifecycle fields.
alter table public.subscriptions
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists trial_converted_at timestamptz,
  add column if not exists past_due_since timestamptz;

create table if not exists public.subscription_invoices (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete restrict,
  subscription_id uuid not null references public.subscriptions(id) on delete restrict,
  plan_code text not null references public.subscription_plans(code),
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null default 'GMD',
  status text not null default 'not_paid'
    check (status in ('draft','not_paid','paid','overdue','cancelled','failed')),
  provider text not null default 'modem_pay',
  provider_invoice_id text unique,
  invoice_number text not null unique,
  payment_link text,
  due_date date,
  period_start timestamptz,
  period_end timestamptz,
  paid_at timestamptz,
  trial_conversion boolean not null default false,
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists subscription_invoices_owner_created_idx
  on public.subscription_invoices(owner_id, created_at desc);
create index if not exists subscription_invoices_status_due_idx
  on public.subscription_invoices(status, due_date);
create index if not exists subscription_invoices_paid_idx
  on public.subscription_invoices(paid_at) where status = 'paid';

alter table public.subscription_invoices enable row level security;
revoke all on public.subscription_invoices from anon, authenticated;
grant all on public.subscription_invoices to service_role;
