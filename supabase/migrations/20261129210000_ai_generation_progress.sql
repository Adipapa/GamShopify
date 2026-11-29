-- Track real lifecycle stages for asynchronous AI store generation.
alter table public.ai_generations
  add column if not exists progress_stage text not null default 'queued',
  add column if not exists progress_message text;
