-- Trusted Seller is an admin-reviewed badge, not a merchant-editable or self-calculated claim.
alter table public.stores add column if not exists trusted_seller boolean not null default false;
create or replace function public.prevent_store_trust_badge_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null
     and (new.verified_business is distinct from old.verified_business
          or new.trusted_seller is distinct from old.trusted_seller) then
    raise exception 'Trust badges can only be changed by Vendora administrators.';
  end if;
  return new;
end;
$$;
drop trigger if exists stores_protect_trust_badges on public.stores;
create trigger stores_protect_trust_badges
before update of verified_business, trusted_seller on public.stores
for each row execute function public.prevent_store_trust_badge_change();
