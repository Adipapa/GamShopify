-- Prevent merchants from setting either trust badge on store creation or later updates.
create or replace function public.prevent_store_trust_badge_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null then
    if tg_op = 'INSERT' then
      if coalesce(new.verified_business,false) or coalesce(new.trusted_seller,false) then
        raise exception 'Trust badges can only be changed by Vendora administrators.';
      end if;
    elsif new.verified_business is distinct from old.verified_business
       or new.trusted_seller is distinct from old.trusted_seller then
      raise exception 'Trust badges can only be changed by Vendora administrators.';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists stores_protect_trust_badges on public.stores;
create trigger stores_protect_trust_badges
before insert or update on public.stores
for each row execute function public.prevent_store_trust_badge_change();
