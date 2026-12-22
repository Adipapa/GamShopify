alter table public.orders
  add column if not exists online_transaction_fee numeric(14,2) not null default 0;

alter table public.payments
  alter column platform_fee_bps set default 200;

create table if not exists public.vendor_payouts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete restrict,
  owner_id uuid not null,
  store_id uuid not null,
  provider text not null default 'modem_pay',
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null default 'GMD',
  network text not null,
  account_number_last4 text,
  provider_reference text unique,
  idempotency_key text not null unique,
  status text not null default 'initiating'
    check (status in ('initiating','pending','completed','failed','pending_review','queued','held_minimum')),
  provider_payload jsonb,
  error_message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists vendor_payouts_status_created_idx
  on public.vendor_payouts(status, created_at desc);

alter table public.vendor_payouts enable row level security;
