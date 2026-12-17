create table if not exists public.merchant_notifications (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 store_id uuid not null references public.stores(id) on delete cascade,
 order_id uuid references public.orders(id) on delete cascade,
 title text not null,
 body text not null,
 href text not null default '/dashboard/orders',
 read_at timestamptz,
 created_at timestamptz not null default now()
);
create index if not exists merchant_notifications_owner_created_idx on public.merchant_notifications(owner_id, created_at desc);
alter table public.merchant_notifications enable row level security;
create policy merchant_notifications_owner_all on public.merchant_notifications
 for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create table if not exists public.merchant_push_subscriptions (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique,
 subscription jsonb not null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists merchant_push_subscriptions_owner_idx on public.merchant_push_subscriptions(owner_id);
alter table public.merchant_push_subscriptions enable row level security;
create policy merchant_push_subscriptions_owner_all on public.merchant_push_subscriptions
 for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
