-- Vendora business verification and performance-based seller trust.
create table if not exists public.store_verifications (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null unique references public.stores(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_type text not null check (business_type in ('sole_proprietor','limited_company','partnership','other')),
  legal_business_name text not null,
  registration_number text,
  tin_number text,
  document_paths jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('draft','pending','approved','rejected','more_info_required','suspended')),
  admin_notes text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  reviewer_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists store_verifications_status_idx on public.store_verifications(status, submitted_at desc);
alter table public.store_verifications enable row level security;
create policy store_verifications_owner_read on public.store_verifications for select to authenticated using (owner_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy store_verifications_owner_insert on public.store_verifications for insert to authenticated with check (owner_id = auth.uid() and status in ('draft','pending') and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy store_verifications_owner_update on public.store_verifications for update to authenticated using (owner_id = auth.uid() and status in ('draft','rejected','more_info_required') and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid())) with check (owner_id = auth.uid() and status in ('draft','pending') and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
alter table public.stores add column if not exists verified_business boolean not null default false;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('verification-documents','verification-documents',false,10485760,array['application/pdf','image/jpeg','image/png'])
on conflict (id) do update set public=false,file_size_limit=10485760,allowed_mime_types=array['application/pdf','image/jpeg','image/png'];
create policy "verification documents owner upload" on storage.objects for insert to authenticated
with check (bucket_id='verification-documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "verification documents owner read" on storage.objects for select to authenticated
using (bucket_id='verification-documents' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "verification documents owner delete" on storage.objects for delete to authenticated
using (bucket_id='verification-documents' and (storage.foldername(name))[1]=auth.uid()::text);

grant select, insert, update on public.store_verifications to authenticated;
