insert into public.order_status_history(order_id,owner_id,previous_status,new_status,reason,actor_id,created_at)
select o.id,o.owner_id,null,o.status,'Order status at history launch',null,o.created_at
from public.orders o
where not exists (
  select 1 from public.order_status_history h where h.order_id=o.id
);
