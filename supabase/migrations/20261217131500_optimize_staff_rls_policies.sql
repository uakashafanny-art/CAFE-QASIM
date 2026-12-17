-- Preserve existing access while avoiding overlapping permissive RLS policies.
-- Staff (including owners) retain the same read/insert access; only owners retain writes.

drop policy if exists cash_closings_owner_all on public.cash_closings;
create policy cash_closings_owner_update on public.cash_closings
for update to authenticated
using ((select public.is_owner()))
with check ((select public.is_owner()));
create policy cash_closings_owner_delete on public.cash_closings
for delete to authenticated
using ((select public.is_owner()));

drop policy if exists categories_owner_all on public.categories;
create policy categories_owner_insert on public.categories
for insert to authenticated
with check ((select public.is_owner()));
create policy categories_owner_update on public.categories
for update to authenticated
using ((select public.is_owner()))
with check ((select public.is_owner()));
create policy categories_owner_delete on public.categories
for delete to authenticated
using ((select public.is_owner()));

drop policy if exists deals_owner_all on public.deals;
create policy deals_owner_insert on public.deals
for insert to authenticated
with check ((select public.is_owner()));
create policy deals_owner_update on public.deals
for update to authenticated
using ((select public.is_owner()))
with check ((select public.is_owner()));
create policy deals_owner_delete on public.deals
for delete to authenticated
using ((select public.is_owner()));

drop policy if exists menu_items_owner_all on public.menu_items;
create policy menu_items_owner_insert on public.menu_items
for insert to authenticated
with check ((select public.is_owner()));
create policy menu_items_owner_update on public.menu_items
for update to authenticated
using ((select public.is_owner()))
with check ((select public.is_owner()));
create policy menu_items_owner_delete on public.menu_items
for delete to authenticated
using ((select public.is_owner()));

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own on public.profiles
for select to authenticated
using ((id = (select auth.uid())) or (select public.is_owner()));
drop policy if exists profiles_owner_update on public.profiles;
create policy profiles_owner_update on public.profiles
for update to authenticated
using ((select public.is_owner()))
with check ((select public.is_owner()));

drop policy if exists cash_closings_staff_read on public.cash_closings;
create policy cash_closings_staff_read on public.cash_closings
for select to authenticated using ((select public.is_staff()));
drop policy if exists categories_staff_read on public.categories;
create policy categories_staff_read on public.categories
for select to authenticated using ((select public.is_staff()));
drop policy if exists deals_staff_read on public.deals;
create policy deals_staff_read on public.deals
for select to authenticated using ((select public.is_staff()));
drop policy if exists menu_items_staff_read on public.menu_items;
create policy menu_items_staff_read on public.menu_items
for select to authenticated using ((select public.is_staff()));
drop policy if exists cash_closings_staff_insert on public.cash_closings;
create policy cash_closings_staff_insert on public.cash_closings
for insert to authenticated with check ((select public.is_staff()));

drop policy if exists order_items_staff_read on public.order_items;
create policy order_items_staff_read on public.order_items
for select to authenticated using ((select public.is_staff()));
drop policy if exists order_status_history_staff_read on public.order_status_history;
create policy order_status_history_staff_read on public.order_status_history
for select to authenticated using ((select public.is_staff()));
drop policy if exists orders_staff_read on public.orders;
create policy orders_staff_read on public.orders
for select to authenticated using ((select public.is_staff()));
drop policy if exists settings_staff_read on public.settings;
create policy settings_staff_read on public.settings
for select to authenticated using ((select public.is_staff()));

drop policy if exists expenses_owner_all on public.expenses;
create policy expenses_owner_select on public.expenses
for select to authenticated using ((select public.is_owner()));
create policy expenses_owner_insert on public.expenses
for insert to authenticated with check ((select public.is_owner()));
create policy expenses_owner_update on public.expenses
for update to authenticated
using ((select public.is_owner()))
with check ((select public.is_owner()));
create policy expenses_owner_delete on public.expenses
for delete to authenticated using ((select public.is_owner()));

drop policy if exists settings_owner_update on public.settings;
create policy settings_owner_update on public.settings
for update to authenticated
using ((select public.is_owner()))
with check ((select public.is_owner()));
