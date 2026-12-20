insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-receipts', 'order-receipts', false, 5242880, array['image/png'])
on conflict (id) do update
set public = false, file_size_limit = 5242880, allowed_mime_types = array['image/png'];

do $$
begin
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Cafe admins upload order receipts') then
    create policy "Cafe admins upload order receipts"
      on storage.objects for insert to authenticated
      with check (bucket_id = 'order-receipts');
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Cafe admins read order receipts') then
    create policy "Cafe admins read order receipts"
      on storage.objects for select to authenticated
      using (bucket_id = 'order-receipts');
  end if;
  if not exists (select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname='Cafe admins update order receipts') then
    create policy "Cafe admins update order receipts"
      on storage.objects for update to authenticated
      using (bucket_id = 'order-receipts')
      with check (bucket_id = 'order-receipts');
  end if;
end $$;
