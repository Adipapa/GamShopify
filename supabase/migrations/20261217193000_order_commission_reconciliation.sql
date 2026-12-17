-- Record provider-confirmed marketplace commission and settlement reconciliation.
alter table public.payments
  add column if not exists platform_fee_bps integer not null default 175,
  add column if not exists platform_fee_amount numeric(14,2),
  add column if not exists merchant_net_amount numeric(14,2),
  add column if not exists settlement_status text not null default 'pending',
  add column if not exists provider_settlement_reference text,
  add column if not exists settlement_at timestamptz;

alter table public.payments
  drop constraint if exists payments_settlement_status_check;
alter table public.payments
  add constraint payments_settlement_status_check
  check (settlement_status in ('pending','reconciled','exception'));

create index if not exists payments_commission_reconciliation_idx
  on public.payments(settlement_status, paid_at desc)
  where status = 'paid';
