create table if not exists public.store_template_purchases (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references public.stores(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  template_id text not null check (template_id in ('impact','clean-commerce','lifestyle')),
  amount numeric(12,2) not null default 250,
  currency text not null default 'GMD',
  status text not null default 'pending' check (status in ('pending','paid','failed','cancelled')),
  provider text not null default 'modem_pay',
  provider_reference text,
  payment_link text,
  paid_at timestamptz,
  provider_payload jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (store_id, template_id)
);

create index if not exists store_template_purchases_owner_idx
  on public.store_template_purchases(owner_id, store_id, status);

alter table public.store_template_purchases enable row level security;
drop policy if exists "Owners can view their store template purchases" on public.store_template_purchases;
create policy "Owners can view their store template purchases"
  on public.store_template_purchases for select
  using (owner_id = auth.uid());

-- Existing stores already using a premium design keep it without paying again.
insert into public.store_template_purchases (store_id, owner_id, template_id, amount, currency, status, paid_at)
select s.id, s.owner_id,
  case s.theme->>'template'
    when 'minimal' then 'clean-commerce'
    when 'classic' then 'lifestyle'
    when 'bold' then 'impact'
    else s.theme->>'template'
  end,
  0, coalesce(s.currency,'GMD'), 'paid', now()
from public.stores s
where s.theme->>'template' in ('impact','clean-commerce','lifestyle','minimal','classic','bold')
on conflict (store_id, template_id) do update
set status='paid', amount=0, paid_at=coalesce(store_template_purchases.paid_at, now()), updated_at=now();
