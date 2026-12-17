alter table public.payments
  add column if not exists settlement_note text;
