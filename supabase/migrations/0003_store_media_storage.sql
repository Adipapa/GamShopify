-- Public product media with private owner-scoped upload paths.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('store-media','store-media',true,5242880,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists store_media_public_read on storage.objects;
create policy store_media_public_read on storage.objects for select to anon, authenticated
using (bucket_id = 'store-media');

drop policy if exists store_media_owner_insert on storage.objects;
create policy store_media_owner_insert on storage.objects for insert to authenticated
with check (bucket_id = 'store-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists store_media_owner_update on storage.objects;
create policy store_media_owner_update on storage.objects for update to authenticated
using (bucket_id = 'store-media' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'store-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists store_media_owner_delete on storage.objects;
create policy store_media_owner_delete on storage.objects for delete to authenticated
using (bucket_id = 'store-media' and (storage.foldername(name))[1] = auth.uid()::text);
