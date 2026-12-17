-- Consolidate public subscriptions into one D500/month Standard plan.
-- Keep legacy plan rows inactive so historical invoice records remain understandable.
insert into public.subscription_plans(code,name,monthly_price,currency,is_active,features)
values ('standard','Standard',500,'GMD',true,'{"store_limit":1,"product_limit":500}'::jsonb)
on conflict (code) do update set
  name=excluded.name,
  monthly_price=excluded.monthly_price,
  currency=excluded.currency,
  is_active=true,
  features=excluded.features;

update public.subscription_plans
set is_active=false
where code in ('starter','growth','business');

update public.subscriptions
set plan_code='standard', updated_at=now()
where plan_code in ('starter','growth','business');

alter table public.subscriptions alter column plan_code set default 'standard';

create or replace function public.provision_new_user_trial()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.subscriptions(owner_id, plan_code, status, trial_started_at, trial_ends_at)
  values (new.id, 'standard', 'trialing', now(), now() + interval '14 days')
  on conflict (owner_id) do nothing;
  return new;
end;
$$;
