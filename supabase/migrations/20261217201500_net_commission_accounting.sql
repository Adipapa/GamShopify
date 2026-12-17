-- Separate the gross platform fee from the provider's share and Vendora's retained commission.
alter table public.payments
  add column if not exists provider_fee_share_amount numeric(14,2),
  add column if not exists vendora_net_commission_amount numeric(14,2);
