create table if not exists public.complaint_messages (
 id uuid primary key default gen_random_uuid(),
 complaint_id uuid not null references public.order_complaints(id) on delete cascade,
 sender_role text not null check (sender_role in ('merchant','admin')),
 sender_id uuid not null,
 body text not null check (char_length(trim(body)) between 1 and 3000),
 created_at timestamptz not null default now()
);
create index if not exists complaint_messages_complaint_created_idx on public.complaint_messages(complaint_id, created_at);
alter table public.complaint_messages enable row level security;
revoke all on public.complaint_messages from anon, authenticated;
grant all on public.complaint_messages to service_role;
