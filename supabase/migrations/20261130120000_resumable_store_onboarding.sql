-- Persist merchant onboarding progress for the template-first setup flow.
alter table public.stores
  add column if not exists onboarding_step text not null default 'store_details';

alter table public.stores
  drop constraint if exists stores_onboarding_step_check;

alter table public.stores
  add constraint stores_onboarding_step_check
  check (onboarding_step in ('store_details','template_selection','manage_products','publish','completed'));

update public.stores
set onboarding_step = case
  when status = 'published' then 'completed'
  when theme is not null then 'manage_products'
  else 'store_details'
end;

alter table public.stores add column if not exists onboarding_prompt text;
