-- Harden verification ownership and remove the obsolete public trust RPC.
drop function if exists public.is_trusted_seller(uuid);
drop policy if exists store_verifications_owner_read on public.store_verifications;
drop policy if exists store_verifications_owner_insert on public.store_verifications;
drop policy if exists store_verifications_owner_update on public.store_verifications;
create policy store_verifications_owner_read on public.store_verifications
for select to authenticated
using (owner_id = auth.uid() and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy store_verifications_owner_insert on public.store_verifications
for insert to authenticated
with check (owner_id = auth.uid() and status in ('draft','pending') and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create policy store_verifications_owner_update on public.store_verifications
for update to authenticated
using (owner_id = auth.uid() and status in ('draft','rejected','more_info_required') and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()))
with check (owner_id = auth.uid() and status in ('draft','pending') and exists (select 1 from public.stores s where s.id = store_id and s.owner_id = auth.uid()));
create index if not exists store_verifications_owner_idx on public.store_verifications(owner_id);
create index if not exists store_verifications_reviewer_idx on public.store_verifications(reviewer_id);
grant select, insert, update on public.store_verifications to authenticated;
