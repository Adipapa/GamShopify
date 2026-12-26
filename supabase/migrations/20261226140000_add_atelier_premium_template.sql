alter table public.store_template_purchases
  drop constraint if exists store_template_purchases_template_id_check;

alter table public.store_template_purchases
  add constraint store_template_purchases_template_id_check
  check (template_id in ('impact','clean-commerce','lifestyle','atelier'));
