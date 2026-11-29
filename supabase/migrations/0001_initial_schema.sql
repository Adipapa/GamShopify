-- GamShopify initial multi-tenant schema.
-- Apply with: supabase db push
create extension if not exists pgcrypto;

create type public.store_status as enum ('draft','published','suspended');
create type public.order_status as enum ('pending','confirmed','processing','ready','out_for_delivery','completed','cancelled');
create type public.payment_status as enum ('unpaid','pending','paid','failed','refunded');
create type public.subscription_status as enum ('trialing','active','past_due','cancelled','expired');

create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  business_name text not null,
  phone text,
  country_code char(2) not null default 'GM',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.stores (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  status public.store_status not null default 'draft',
  currency char(3) not null default 'GMD',
  locale text not null default 'en-GM',
  theme jsonb not null default '{}'::jsonb,
  content jsonb not null default '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint stores_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);
create index stores_owner_idx on public.stores(owner_id);

create table public.store_domains (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  hostname text not null unique,
  is_primary boolean not null default true,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  slug text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique(store_id, slug)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  slug text not null,
  description text,
  sku text,
  price numeric(14,2) not null check (price >= 0),
  compare_at_price numeric(14,2) check (compare_at_price is null or compare_at_price >= price),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  track_inventory boolean not null default true,
  is_active boolean not null default true,
  images jsonb not null default '[]'::jsonb,
  attributes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id, slug)
);
create index products_store_active_idx on public.products(store_id, is_active);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  email text,
  phone text not null,
  created_at timestamptz not null default now()
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  name text not null,
  charge numeric(14,2) not null default 0 check (charge >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  order_number text not null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  delivery_address text,
  fulfillment_method text not null default 'delivery' check (fulfillment_method in ('delivery','pickup')),
  delivery_zone_id uuid references public.delivery_zones(id) on delete set null,
  subtotal numeric(14,2) not null check (subtotal >= 0),
  delivery_fee numeric(14,2) not null default 0 check (delivery_fee >= 0),
  total numeric(14,2) not null check (total >= 0),
  currency char(3) not null default 'GMD',
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id, order_number)
);
create index orders_owner_created_idx on public.orders(owner_id, created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(14,2) not null check (unit_price >= 0),
  line_total numeric(14,2) not null check (line_total >= 0)
);

create table public.payment_connections (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  provider text not null check (provider = 'wave'),
  provider_account_ref text,
  status text not null default 'not_connected' check (status in ('not_connected','pending','connected','rejected')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(store_id, provider)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'wave',
  provider_reference text unique,
  amount numeric(14,2) not null check (amount >= 0),
  currency char(3) not null default 'GMD',
  status public.payment_status not null default 'pending',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  plan_code text not null default 'starter',
  status public.subscription_status not null default 'trialing',
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default (now() + interval '14 days'),
  current_period_start timestamptz,
  current_period_end timestamptz,
  provider_customer_ref text,
  provider_subscription_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.store_versions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  version_number integer not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique(store_id, version_number)
);

create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  prompt text not null,
  output jsonb,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  store_id uuid references public.stores(id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- RLS: merchant-owned tables are only visible to the authenticated owner.
do $$
declare t text;
begin
  foreach t in array array['merchants','stores','categories','products','customers','delivery_zones','orders','payment_connections','payments','subscriptions','store_versions','ai_generations'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid())', t || '_owner_all', t);
  end loop;
end $$;

alter table public.store_domains enable row level security;
create policy store_domains_owner_all on public.store_domains for all to authenticated
using (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
with check (exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));

alter table public.order_items enable row level security;
create policy order_items_owner_all on public.order_items for all to authenticated
using (exists (select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()))
with check (exists (select 1 from public.orders o where o.id = order_id and o.owner_id = auth.uid()));

alter table public.audit_logs enable row level security;
create policy audit_logs_owner_read on public.audit_logs for select to authenticated
using (actor_id = auth.uid());

-- Public read access is intentionally restricted to published stores and active products.
create policy stores_public_published on public.stores for select to anon, authenticated
using (status = 'published');
create policy products_public_active on public.products for select to anon, authenticated
using (is_active = true and exists (select 1 from public.stores s where s.id = store_id and s.status = 'published'));

-- Keep updated_at consistent for mutable records.
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['merchants','stores','products','orders','payment_connections','subscriptions'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.set_updated_at()', t || '_set_updated_at', t);
  end loop;
end $$;
