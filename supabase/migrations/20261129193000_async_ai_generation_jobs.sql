-- Add lifecycle fields for asynchronous AI store generation jobs.
alter table public.ai_generations
  add column if not exists error_message text,
  add column if not exists completed_at timestamptz,
  add column if not exists version_number integer;

create index if not exists ai_generations_owner_created_idx
  on public.ai_generations(owner_id, created_at desc);
