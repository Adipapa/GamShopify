-- Ensure ON CONFLICT (store_id, template_id) is supported even on databases
-- where the purchase table existed before its unique constraint was added.
create unique index if not exists store_template_purchases_store_template_uidx
  on public.store_template_purchases(store_id, template_id);

grant all on table public.store_template_purchases to service_role;
grant select on table public.store_template_purchases to authenticated;
