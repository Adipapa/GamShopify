-- Automatically provision a 14-day trial for every new account.
create or replace function public.provision_new_user_trial()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.subscriptions(owner_id, plan_code, status, trial_started_at, trial_ends_at)
  values (new.id, 'starter', 'trialing', now(), now() + interval '14 days')
  on conflict (owner_id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_trial on auth.users;
create trigger on_auth_user_created_trial
after insert on auth.users
for each row execute procedure public.provision_new_user_trial();

create table if not exists public.subscription_plans (
  code text primary key,
  name text not null,
  monthly_price numeric(14,2) not null check (monthly_price >= 0),
  currency char(3) not null default 'GMD',
  is_active boolean not null default true,
  features jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
insert into public.subscription_plans(code,name,monthly_price,currency,features) values
('starter','Starter',300,'GMD','{"store_limit":1,"product_limit":50,"staff_limit":1}'::jsonb),
('growth','Growth',750,'GMD','{"store_limit":1,"product_limit":500,"staff_limit":3}'::jsonb),
('business','Business',1500,'GMD','{"store_limit":3,"product_limit":5000,"staff_limit":10}'::jsonb)
on conflict (code) do nothing;
alter table public.subscription_plans enable row level security;
create policy subscription_plans_public_read on public.subscription_plans for select to anon, authenticated using (is_active = true);
