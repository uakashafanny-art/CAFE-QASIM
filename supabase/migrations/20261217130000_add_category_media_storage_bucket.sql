-- Add the public media bucket used by category image/video uploads.
-- Public reads are intentional because these assets are rendered on the customer website.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'category-media',
  'category-media',
  true,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists category_media_public_read on storage.objects;
create policy category_media_public_read on storage.objects
for select to anon, authenticated
using (bucket_id = 'category-media');

drop policy if exists category_media_owner_insert on storage.objects;
create policy category_media_owner_insert on storage.objects
for insert to authenticated
with check (bucket_id = 'category-media' and public.is_owner());

drop policy if exists category_media_owner_update on storage.objects;
create policy category_media_owner_update on storage.objects
for update to authenticated
using (bucket_id = 'category-media' and public.is_owner())
with check (bucket_id = 'category-media' and public.is_owner());

drop policy if exists category_media_owner_delete on storage.objects;
create policy category_media_owner_delete on storage.objects
for delete to authenticated
using (bucket_id = 'category-media' and public.is_owner());
