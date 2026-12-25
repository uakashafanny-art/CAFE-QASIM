import assert from 'node:assert/strict';
import test from 'node:test';
import { fetchMenuFromSupabase, type MenuQueryClientLike } from './menuService';

const LEGACY_LIVE_CATEGORIES = [
  { id: 1, name: 'Nashta', sort_order: 1, is_active: true },
  { id: 2, name: 'Salan', sort_order: 2, is_active: true },
  { id: 3, name: 'Karahi', sort_order: 3, is_active: true },
  { id: 4, name: 'BBQ', sort_order: 4, is_active: true },
  { id: 5, name: 'Fast Food', sort_order: 5, is_active: true },
  { id: 6, name: 'Chai & Drinks', sort_order: 6, is_active: true },
];

const LEGACY_LIVE_DB_ITEMS = [
  { id: 1, category_id: 1, categories: { name: 'Nashta' }, name: 'Aloo Paratha', rate: 150, is_available: true, is_active: true, sort_order: 1 },
  { id: 2, category_id: 5, categories: { name: 'Fast Food' }, name: 'Chicken Cheese Paratha', rate: 250, is_available: true, is_active: true, sort_order: 2 },
  { id: 3, category_id: 1, categories: { name: 'Nashta' }, name: 'Sada Paratha', rate: 80, is_available: true, is_active: true, sort_order: 3 },
  { id: 4, category_id: 1, categories: { name: 'Nashta' }, name: 'Omelette', rate: 80, is_available: true, is_active: true, sort_order: 4 },
  { id: 5, category_id: 1, categories: { name: 'Nashta' }, name: 'Fry Egg', rate: 60, is_available: true, is_active: true, sort_order: 5 },
  { id: 6, category_id: 1, categories: { name: 'Nashta' }, name: 'Channay Plate', rate: 250, is_available: true, is_active: true, sort_order: 6 },
  { id: 7, category_id: 1, categories: { name: 'Nashta' }, name: 'Halwa Puri', rate: 250, is_available: true, is_active: true, sort_order: 7 },
  { id: 8, category_id: 1, categories: { name: 'Nashta' }, name: 'Doodh Patti + Paratha', rate: 200, is_available: true, is_active: true, sort_order: 8 },
  { id: 9, category_id: 1, categories: { name: 'Nashta' }, name: 'Qeema Paratha', rate: 300, is_available: true, is_active: true, sort_order: 9 },
  { id: 33, category_id: 3, categories: { name: 'Karahi' }, name: 'Tandoori Naan', rate: 60, is_available: true, is_active: true, sort_order: 33 },
  { id: 34, category_id: 3, categories: { name: 'Karahi' }, name: 'Roti', rate: 30, is_available: true, is_active: true, sort_order: 34 },
  { id: 37, category_id: 5, categories: { name: 'Fast Food' }, name: 'Chicken Tikka', rate: 350, is_available: true, is_active: true, sort_order: 37 },
  { id: 47, category_id: 5, categories: { name: 'Fast Food' }, name: 'Chicken Tikka Pizza (M)', rate: 999, is_available: true, is_active: true, sort_order: 47 },
];

function makeFakeQuery(result: { data: unknown[] | null; error: { message: string; code?: string; status?: number } | null }) {
  const chain: any = {
    order: () => chain,
    eq: () => chain,
    then: (resolve: (val: unknown) => unknown, reject?: (err: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return chain;
}

function makeFakeClient(handlers: {
  categories: { data: unknown[] | null; error: { message: string; code?: string; status?: number } | null };
  itemsWithJoin: { data: unknown[] | null; error: { message: string; code?: string; status?: number } | null };
  itemsFlat?: { data: unknown[] | null; error: { message: string; code?: string; status?: number } | null };
}): MenuQueryClientLike {
  return {
    from: (table: string) => ({
      select: (columns: string) => {
        if (table === 'categories') return makeFakeQuery(handlers.categories);
        if (columns.includes('categories(')) return makeFakeQuery(handlers.itemsWithJoin);
        return makeFakeQuery(handlers.itemsFlat ?? handlers.itemsWithJoin);
      },
    }),
  };
}

test('fetchMenuFromSupabase preserves exact live DB rates and names when DB lacks Paratha and Roti & Naan category rows', async () => {
  const client = makeFakeClient({
    categories: { data: LEGACY_LIVE_CATEGORIES, error: null },
    itemsWithJoin: { data: LEGACY_LIVE_DB_ITEMS, error: null },
  });

  const res = await fetchMenuFromSupabase(client, false);
  assert.equal(res.schemaMissing, false);
  assert.ok(res.data);
  assert.equal(res.data.source, 'supabase');

  const catNames = res.data.categories.map((c) => c.name);
  assert.ok(catNames.includes('Paratha'));
  assert.ok(catNames.includes('Roti & Naan'));
  assert.ok(catNames.includes('BBQ'));

  const byId = new Map(res.data.items.map((i) => [i.id, i]));

  // Exact live rates & names preserved, only category changed
  assert.deepEqual(
    { name: byId.get(1)?.name, rate: byId.get(1)?.rate, cat: byId.get(1)?.category_name },
    { name: 'Aloo Paratha', rate: 150, cat: 'Paratha' }
  );
  assert.deepEqual(
    { name: byId.get(2)?.name, rate: byId.get(2)?.rate, cat: byId.get(2)?.category_name },
    { name: 'Chicken Cheese Paratha', rate: 250, cat: 'Paratha' }
  );
  assert.deepEqual(
    { name: byId.get(3)?.name, rate: byId.get(3)?.rate, cat: byId.get(3)?.category_name },
    { name: 'Sada Paratha', rate: 80, cat: 'Paratha' }
  );
  assert.deepEqual(
    { name: byId.get(9)?.name, rate: byId.get(9)?.rate, cat: byId.get(9)?.category_name },
    { name: 'Qeema Paratha', rate: 300, cat: 'Paratha' }
  );
  assert.deepEqual(
    { name: byId.get(4)?.name, rate: byId.get(4)?.rate, cat: byId.get(4)?.category_name },
    { name: 'Omelette', rate: 80, cat: 'Nashta' }
  );
  assert.deepEqual(
    { name: byId.get(5)?.name, rate: byId.get(5)?.rate, cat: byId.get(5)?.category_name },
    { name: 'Fry Egg', rate: 60, cat: 'Nashta' }
  );
  assert.deepEqual(
    { name: byId.get(6)?.name, rate: byId.get(6)?.rate, cat: byId.get(6)?.category_name },
    { name: 'Channay Plate', rate: 250, cat: 'Nashta' }
  );
  assert.deepEqual(
    { name: byId.get(7)?.name, rate: byId.get(7)?.rate, cat: byId.get(7)?.category_name },
    { name: 'Halwa Puri', rate: 250, cat: 'Nashta' }
  );
  assert.deepEqual(
    { name: byId.get(8)?.name, rate: byId.get(8)?.rate, cat: byId.get(8)?.category_name },
    { name: 'Doodh Patti + Paratha', rate: 200, cat: 'Nashta' }
  );
  assert.deepEqual(
    { name: byId.get(33)?.name, rate: byId.get(33)?.rate, cat: byId.get(33)?.category_name },
    { name: 'Tandoori Naan', rate: 60, cat: 'Roti & Naan' }
  );
  assert.deepEqual(
    { name: byId.get(34)?.name, rate: byId.get(34)?.rate, cat: byId.get(34)?.category_name },
    { name: 'Roti', rate: 30, cat: 'Roti & Naan' }
  );
  assert.deepEqual(
    { name: byId.get(37)?.name, rate: byId.get(37)?.rate, cat: byId.get(37)?.category_name },
    { name: 'Chicken Tikka', rate: 350, cat: 'BBQ' }
  );
  // Tikka Pizza stays in Fast Food!
  assert.deepEqual(
    { name: byId.get(47)?.name, rate: byId.get(47)?.rate, cat: byId.get(47)?.category_name },
    { name: 'Chicken Tikka Pizza (M)', rate: 999, cat: 'Fast Food' }
  );
});

test('fetchMenuFromSupabase still loads live DB rates when categories query fails or embedded join fails', async () => {
  const flatItems = LEGACY_LIVE_DB_ITEMS.map(({ categories: _c, ...rest }) => rest);

  const client = makeFakeClient({
    categories: { data: null, error: { message: 'categories RLS/timeout', status: 500 } },
    itemsWithJoin: { data: null, error: { message: 'Could not find relationship', code: 'PGRST200' } },
    itemsFlat: { data: flatItems, error: null },
  });

  const res = await fetchMenuFromSupabase(client, false);
  assert.equal(res.schemaMissing, false);
  assert.ok(res.data);
  assert.equal(res.data.source, 'supabase');
  assert.equal(res.data.items.length, LEGACY_LIVE_DB_ITEMS.length);

  const byId = new Map(res.data.items.map((i) => [i.id, i]));
  assert.equal(byId.get(1)?.rate, 150);
  assert.equal(byId.get(1)?.category_name, 'Paratha');
  assert.equal(byId.get(9)?.rate, 300);
  assert.equal(byId.get(9)?.category_name, 'Paratha');
  assert.equal(byId.get(4)?.rate, 80);
  assert.equal(byId.get(33)?.category_name, 'Roti & Naan');
  assert.equal(byId.get(37)?.category_name, 'BBQ');
  assert.ok(res.data.categories.some((c) => c.name === 'Paratha'));
  assert.ok(res.data.categories.some((c) => c.name === 'Roti & Naan'));
});

test('fetchMenuFromSupabase signals schemaMissing only when menu_items table itself is missing/unreachable', async () => {
  const client = makeFakeClient({
    categories: { data: null, error: { message: 'Could not find the table public.categories', code: 'PGRST205', status: 404 } },
    itemsWithJoin: { data: null, error: { message: 'Could not find the table public.menu_items', code: 'PGRST205', status: 404 } },
  });

  const res = await fetchMenuFromSupabase(client, false);
  assert.equal(res.data, null);
  assert.equal(res.schemaMissing, true);
});
