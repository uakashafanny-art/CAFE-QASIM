import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_CART_ITEM_QTY,
  reconcileCartWithCatalog,
  sanitizeCartItems,
  type CartItem,
} from './cartStorage';
import type { Deal, MenuItem } from '../types/db';

function makeMenuItem(overrides: Partial<MenuItem> & Pick<MenuItem, 'id' | 'name' | 'rate'>): MenuItem {
  return {
    category_id: 1,
    category_name: 'Paratha',
    description: null,
    badge: null,
    image_url: null,
    is_available: true,
    is_active: true,
    sort_order: overrides.id,
    ...overrides,
  };
}

function makeDeal(overrides: Partial<Deal> & Pick<Deal, 'id' | 'name' | 'price'>): Deal {
  return {
    description: 'Deal',
    badge: null,
    image_url: null,
    is_available: true,
    is_active: true,
    sort_order: overrides.id,
    ...overrides,
  };
}

test('sanitizeCartItems removes corrupt, zero-qty, negative-rate, and invalid entries', () => {
  const { items, hadInvalidEntries } = sanitizeCartItems({
    items: [
      null,
      'bad',
      { type: 'item', id: 0, name: 'Zero ID', rate: 100, qty: 1 },
      { type: 'item', id: 1, name: '', rate: 100, qty: 1 },
      { type: 'item', id: 2, name: 'Negative Rate', rate: -50, qty: 1 },
      { type: 'item', id: 3, name: 'Zero Qty', rate: 100, qty: 0 },
      { type: 'unknown', id: 4, name: 'Unknown Type', rate: 100, qty: 1 },
      { type: 'item', id: 5, name: 'Aloo Paratha', rate: 120, qty: 2, image_url: '  ' },
      { type: 'item', id: 5, name: 'Aloo Paratha', rate: 120, qty: 25 },
      { type: 'deal', id: 101, name: 'Family Deal', rate: 1999, qty: 1, key: 'deal:101', image_url: '/images/deals/101.jpg' },
    ],
  });

  assert.equal(hadInvalidEntries, true);
  assert.equal(items.length, 2);
  assert.equal(items[0].key, 'item:5');
  assert.equal(items[0].qty, MAX_CART_ITEM_QTY);
  assert.equal(items[0].image_url, null);
  assert.equal(items[1].key, 'deal:101');
  assert.equal(items[1].rate, 1999);
});

test('sanitizeCartItems returns clean array unchanged when valid', () => {
  const valid: CartItem[] = [
    {
      key: 'item:7',
      type: 'item',
      id: 7,
      name: 'Kashmiri Chai',
      rate: 200,
      image_url: '/images/menu/7.jpg',
      qty: 2,
    },
  ];
  const res = sanitizeCartItems({ items: valid });
  assert.equal(res.hadInvalidEntries, false);
  assert.deepEqual(res.items, valid);
});

test('reconcileCartWithCatalog prunes removed/inactive items and refreshes prices', () => {
  const cart: CartItem[] = [
    { key: 'item:1', type: 'item', id: 1, name: 'Aloo Paratha', rate: 100, image_url: null, qty: 2 },
    { key: 'item:2', type: 'item', id: 2, name: 'Removed Item', rate: 300, image_url: null, qty: 1 },
    { key: 'item:3', type: 'item', id: 3, name: 'Inactive Item', rate: 250, image_url: null, qty: 1 },
    { key: 'deal:10', type: 'deal', id: 10, name: 'Deal 10', rate: 500, image_url: null, qty: 1 },
    { key: 'deal:99', type: 'deal', id: 99, name: 'Gone Deal', rate: 800, image_url: null, qty: 1 },
  ];

  // Should be a safe no-op while menuItems is empty (before catalog loads)
  const preLoad = reconcileCartWithCatalog(cart, [], []);
  assert.equal(preLoad.changed, false);
  assert.equal(preLoad.items.length, 5);

  const liveMenu = [
    makeMenuItem({ id: 1, name: 'Aloo Paratha Special', rate: 120, is_active: true }),
    makeMenuItem({ id: 3, name: 'Inactive Item', rate: 250, is_active: false }),
  ];
  const liveDeals = [makeDeal({ id: 10, name: 'Deal 10', price: 550, is_active: true })];

  const reconciled = reconcileCartWithCatalog(cart, liveMenu, liveDeals);
  assert.equal(reconciled.changed, true);
  assert.equal(reconciled.items.length, 2);
  assert.equal(reconciled.items[0].name, 'Aloo Paratha Special');
  assert.equal(reconciled.items[0].rate, 120);
  assert.equal(reconciled.items[1].rate, 550);
});
