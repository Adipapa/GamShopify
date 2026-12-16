-- Private, unguessable customer access key for order tracking links.
alter table public.orders add column if not exists tracking_token text;
create unique index if not exists orders_tracking_token_unique on public.orders(tracking_token) where tracking_token is not null;
