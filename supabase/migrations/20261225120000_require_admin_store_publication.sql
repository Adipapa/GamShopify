-- Stores are submitted by merchants for review and only platform admins can publish them.
alter type public.store_status add value if not exists 'pending_review';

create or replace function public.prevent_owner_store_publication()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.status = 'published'
     and old.status is distinct from 'published'
     and current_user <> 'service_role' then
    raise exception 'Only a Vendora administrator can publish a store.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists stores_prevent_owner_publication on public.stores;
create trigger stores_prevent_owner_publication
before update of status on public.stores
for each row execute function public.prevent_owner_store_publication();
