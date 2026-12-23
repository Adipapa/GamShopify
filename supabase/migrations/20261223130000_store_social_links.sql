-- Vendor-managed social and website links displayed on public store pages.
alter table public.stores
  add column if not exists social_links jsonb not null default '{}'::jsonb;

comment on column public.stores.social_links is
  'Public vendor-managed social profile URLs (website, Instagram, Facebook, TikTok, YouTube, WhatsApp).';

