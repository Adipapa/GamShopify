alter table public.stores
  add column if not exists category text,
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists business_address text,
  add column if not exists delivery_enabled boolean not null default false,
  add column if not exists pickup_enabled boolean not null default false,
  add column if not exists return_policy text,
  add column if not exists terms text,
  add column if not exists setup_step smallint not null default 0,
  add column if not exists setup_completed_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'stores_setup_step_range'
      and conrelid = 'public.stores'::regclass
  ) then
    alter table public.stores
      add constraint stores_setup_step_range check (setup_step between 0 and 7);
  end if;
end $$;

-- Existing stores predate the guided wizard. Preserve access for current merchants
-- and apply the new onboarding requirement only to newly created stores.
update public.stores
set setup_step = 7,
    setup_completed_at = coalesce(setup_completed_at, published_at, created_at),
    delivery_enabled = true
where setup_completed_at is null;
