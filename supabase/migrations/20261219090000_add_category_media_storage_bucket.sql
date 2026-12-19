-- Ensure category banner media storage exists with the expected limits.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'category-media',
  'category-media',
  true,
  26214400,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']::text[]
)
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Policies are created only when absent, so this migration is safe to re-run.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'category_media_public_read') then
    create policy category_media_public_read on storage.objects
      for select to anon, authenticated
      using (bucket_id = 'category-media');
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'category_media_owner_insert') then
    create policy category_media_owner_insert on storage.objects
      for insert to authenticated
      with check (bucket_id = 'category-media' and public.is_owner());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'category_media_owner_update') then
    create policy category_media_owner_update on storage.objects
      for update to authenticated
      using (bucket_id = 'category-media' and public.is_owner())
      with check (bucket_id = 'category-media' and public.is_owner());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'category_media_owner_delete') then
    create policy category_media_owner_delete on storage.objects
      for delete to authenticated
      using (bucket_id = 'category-media' and public.is_owner());
  end if;
end
$$;

notify pgrst, 'reload schema';
