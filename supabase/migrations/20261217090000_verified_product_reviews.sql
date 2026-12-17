-- Verified-purchase product reviews with merchant moderation.
create table if not exists public.product_reviews (
 id uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade,
 order_id uuid not null references public.orders(id) on delete cascade,
 reviewer_name text not null,
 rating integer not null check (rating between 1 and 5),
 title text not null default '',
 body text not null default '',
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(order_id,product_id)
);
create index if not exists product_reviews_product_approved_idx on public.product_reviews(product_id,status,created_at desc);
create index if not exists product_reviews_store_status_idx on public.product_reviews(store_id,status,created_at desc);
alter table public.product_reviews enable row level security;
create policy product_reviews_public_approved on public.product_reviews for select to anon,authenticated using (status='approved');
create policy product_reviews_merchant_read on public.product_reviews for select to authenticated using (exists(select 1 from public.stores s where s.id=store_id and s.owner_id=auth.uid()));
create trigger product_reviews_set_updated_at before update on public.product_reviews for each row execute function public.set_updated_at();

grant select on table public.product_reviews to anon, authenticated;
grant all on table public.product_reviews to service_role;
