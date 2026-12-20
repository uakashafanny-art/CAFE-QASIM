drop policy if exists "Cafe admins upload order receipts" on storage.objects;
drop policy if exists "Cafe admins read order receipts" on storage.objects;
drop policy if exists "Cafe admins update order receipts" on storage.objects;

create policy "Cafe admins upload order receipts"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'order-receipts' and owner_id = (select auth.uid()::text));

create policy "Cafe admins read order receipts"
  on storage.objects for select to authenticated
  using (bucket_id = 'order-receipts' and owner_id = (select auth.uid()::text));

create policy "Cafe admins update order receipts"
  on storage.objects for update to authenticated
  using (bucket_id = 'order-receipts' and owner_id = (select auth.uid()::text))
  with check (bucket_id = 'order-receipts' and owner_id = (select auth.uid()::text));
