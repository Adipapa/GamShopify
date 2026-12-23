alter table public.stores
  add column if not exists preferred_payment_methods text[] not null
  default array['modem_pay']::text[];

comment on column public.stores.preferred_payment_methods is
  'Vendor-declared payment preferences only; does not mean a payment method is connected or enabled.';
