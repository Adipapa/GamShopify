-- Prevent store owners from reversing an administrator-imposed suspension.
-- Admin operations use the service_role client and remain able to restore stores.
create or replace function public.prevent_owner_store_unsuspension()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if old.status = 'suspended'
     and new.status <> 'suspended'
     and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'This store is suspended by the platform. Contact Vendora support to request restoration.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists stores_prevent_owner_unsuspension on public.stores;
create trigger stores_prevent_owner_unsuspension
before update of status on public.stores
for each row execute function public.prevent_owner_store_unsuspension();
