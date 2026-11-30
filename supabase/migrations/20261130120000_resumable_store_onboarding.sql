-- Persist the merchant onboarding checkpoint so interrupted setup can resume.
alter table public.stores
  add column if not exists onboarding_step text not null default 'store_details';

alter table public.stores
  drop constraint if exists stores_onboarding_step_check;

alter table public.stores
  add constraint stores_onboarding_step_check
  check (onboarding_step in ('store_details','ai_studio','publish','completed'));

update public.stores
set onboarding_step = case
  when status = 'published' then 'completed'
  when content <> '{}'::jsonb then 'publish'
  else 'store_details'
end;

alter table public.stores add column if not exists onboarding_prompt text;
