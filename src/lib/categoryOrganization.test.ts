import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_CATEGORIES, SEED_MENU_ITEMS } from '../data/seedData';
import type { Category, MenuItem } from '../types/db';
import {
  isRotiOrNaanItem,
  isStandaloneParathaItem,
  normalizeMenuCategoriesAndItems,
} from './categoryOrganization';
import { findCategoryBySlug, getMenuCategoryPath } from './categoryRoutes';

function itemsIn(items: MenuItem[], categoryName: string): MenuItem[] {
  return items.filter((it) => it.category_name === categoryName);
}

test('seed categories include Paratha and Roti & Naan with exact routes', () => {
  const names = SEED_CATEGORIES.map((c) => c.name);
  assert.deepEqual(names, [
    'Nashta',
    'Paratha',
    'Salan',
    'Karahi',
    'Roti & Naan',
    'BBQ',
    'Fast Food',
    'Chai & Drinks',
  ]);

  assert.equal(getMenuCategoryPath('Paratha'), '/menu/paratha');
  assert.equal(getMenuCategoryPath('Roti & Naan'), '/menu/roti-naan');
  assert.equal(findCategoryBySlug('paratha', SEED_CATEGORIES)?.name, 'Paratha');
  assert.equal(findCategoryBySlug('roti-naan', SEED_CATEGORIES)?.name, 'Roti & Naan');
});

test('all standalone parathas belong only to Paratha, never Nashta or Fast Food', () => {
  const parathas = itemsIn(SEED_MENU_ITEMS, 'Paratha');
  assert.deepEqual(
    parathas.map((i) => ({ id: i.id, name: i.name, rate: i.rate })),
    [
      { id: 1, name: 'Aloo Paratha', rate: 120 },
      { id: 2, name: 'Chicken Paratha', rate: 220 },
      { id: 3, name: 'Sada Paratha', rate: 80 },
      { id: 9, name: 'Qeema Paratha', rate: 250 },
    ]
  );

  // Doodh Patti + Paratha combo stays in Nashta
  const nashta = itemsIn(SEED_MENU_ITEMS, 'Nashta');
  assert.ok(nashta.some((i) => i.id === 8 && i.name === 'Doodh Patti + Paratha' && i.rate === 180));
  assert.equal(
    nashta.filter((i) => isStandaloneParathaItem(i.name)).length,
    0,
    'Nashta must not contain standalone paratha items'
  );

  const fastFood = itemsIn(SEED_MENU_ITEMS, 'Fast Food');
  assert.equal(
    fastFood.filter((i) => isStandaloneParathaItem(i.name)).length,
    0,
    'Fast Food must not contain standalone paratha items'
  );
  // Burger & Shawarma stay intact in Fast Food
  assert.ok(fastFood.some((i) => i.id === 44 && i.name === 'Zinger Burger' && i.rate === 450));
  assert.ok(fastFood.some((i) => i.id === 45 && i.name === 'Beef Burger' && i.rate === 550));
  assert.ok(fastFood.some((i) => i.id === 46 && i.name === 'Chicken Shawarma' && i.rate === 250));
});

test('Tandoori Naan and Roti belong only to Roti & Naan, never Karahi or Salan', () => {
  const rotiNaan = itemsIn(SEED_MENU_ITEMS, 'Roti & Naan');
  assert.deepEqual(
    rotiNaan.map((i) => ({ id: i.id, name: i.name, rate: i.rate })),
    [
      { id: 33, name: 'Tandoori Naan', rate: 60 },
      { id: 34, name: 'Roti', rate: 30 },
    ]
  );

  const karahi = itemsIn(SEED_MENU_ITEMS, 'Karahi');
  assert.equal(karahi.length, 6);
  assert.equal(
    karahi.filter((i) => isRotiOrNaanItem(i.name)).length,
    0,
    'Karahi must not contain roti or naan'
  );

  const salan = itemsIn(SEED_MENU_ITEMS, 'Salan');
  assert.equal(salan.length, 17);
  assert.equal(
    salan.filter((i) => isRotiOrNaanItem(i.name) || isStandaloneParathaItem(i.name)).length,
    0,
    'Salan must not contain roti, naan, or paratha'
  );
});

test('all 56 seed items keep unique IDs and original unchanged rates', () => {
  assert.equal(SEED_MENU_ITEMS.length, 56);
  const byId = new Map(SEED_MENU_ITEMS.map((i) => [i.id, i]));
  assert.equal(byId.size, 56);

  assert.equal(byId.get(1)?.rate, 120);
  assert.equal(byId.get(2)?.rate, 220);
  assert.equal(byId.get(3)?.rate, 80);
  assert.equal(byId.get(4)?.rate, 120);
  assert.equal(byId.get(5)?.rate, 100);
  assert.equal(byId.get(6)?.rate, 150);
  assert.equal(byId.get(7)?.rate, 250);
  assert.equal(byId.get(8)?.rate, 180);
  assert.equal(byId.get(9)?.rate, 250);
  assert.equal(byId.get(33)?.rate, 60);
  assert.equal(byId.get(34)?.rate, 30);
  assert.equal(byId.get(44)?.rate, 450);
  assert.equal(byId.get(46)?.rate, 250);
});

test('normalizeMenuCategoriesAndItems upgrades legacy 6-category DB snapshot without mutating rates/IDs', () => {
  const legacyCategories: Category[] = [
    { id: 1, name: 'Nashta', sort_order: 1, is_active: true },
    { id: 2, name: 'Salan', sort_order: 2, is_active: true },
    { id: 3, name: 'Karahi', sort_order: 3, is_active: true },
    { id: 4, name: 'BBQ', sort_order: 4, is_active: true },
    { id: 5, name: 'Fast Food', sort_order: 5, is_active: true },
    { id: 6, name: 'Chai & Drinks', sort_order: 6, is_active: true },
  ];

  const legacyItems: MenuItem[] = [
    { id: 1, category_id: 1, category_name: 'Nashta', name: 'Aloo Paratha', description: null, rate: 150, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 1 },
    { id: 2, category_id: 5, category_name: 'Fast Food', name: 'Chicken Cheese Paratha', description: null, rate: 250, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 2 },
    { id: 8, category_id: 1, category_name: 'Nashta', name: 'Doodh Patti + Paratha', description: null, rate: 200, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 3 },
    { id: 9, category_id: 1, category_name: 'Nashta', name: 'Qeema Paratha', description: null, rate: 300, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 4 },
    { id: 10, category_id: 2, category_name: 'Salan', name: 'Chicken Salan (Half Plate)', description: 'Served with roti/naan', rate: 250, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 5 },
    { id: 33, category_id: 3, category_name: 'Karahi', name: 'Tandoori Naan', description: null, rate: 60, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 6 },
    { id: 34, category_id: 3, category_name: 'Karahi', name: 'Garlic Naan', description: null, rate: 90, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 7 },
    { id: 37, category_id: 5, category_name: 'Fast Food', name: 'Chicken Tikka', description: null, rate: 350, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 8 },
    { id: 44, category_id: 5, category_name: 'Fast Food', name: 'Zinger Burger', description: null, rate: 450, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 9 },
    { id: 47, category_id: 5, category_name: 'Fast Food', name: 'Chicken Tikka Pizza (M)', description: null, rate: 999, badge: null, image_url: null, is_available: true, is_active: true, sort_order: 10 },
  ];

  const res = normalizeMenuCategoriesAndItems(legacyCategories, legacyItems);
  assert.ok(res.categories.some((c) => c.name === 'Paratha'));
  assert.ok(res.categories.some((c) => c.name === 'Roti & Naan'));

  const byId = new Map(res.items.map((i) => [i.id, i]));
  assert.equal(byId.get(1)?.category_name, 'Paratha');
  assert.equal(byId.get(1)?.rate, 150);
  assert.equal(byId.get(2)?.category_name, 'Paratha');
  assert.equal(byId.get(2)?.rate, 250);
  assert.equal(byId.get(8)?.category_name, 'Nashta');
  assert.equal(byId.get(8)?.rate, 200);
  assert.equal(byId.get(9)?.category_name, 'Paratha');
  assert.equal(byId.get(9)?.rate, 300);
  assert.equal(byId.get(10)?.category_name, 'Salan'); // description mentions roti/naan, MUST stay in Salan!
  assert.equal(byId.get(33)?.category_name, 'Roti & Naan');
  assert.equal(byId.get(34)?.category_name, 'Roti & Naan');
  assert.equal(byId.get(34)?.rate, 90);
  assert.equal(byId.get(37)?.category_name, 'BBQ'); // standalone tikka moves to BBQ
  assert.equal(byId.get(37)?.rate, 350);
  assert.equal(byId.get(44)?.category_name, 'Fast Food');
  assert.equal(byId.get(47)?.category_name, 'Fast Food'); // Chicken Tikka Pizza stays in Fast Food
});
