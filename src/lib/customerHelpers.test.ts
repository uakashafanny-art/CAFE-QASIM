import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_WA_PHONE,
  buildWhatsAppOrderUrl,
  getBestsellerItems,
  getChaiUpsellItems,
  groupMenuItemsByVariant,
  normalizeWaPhone,
  parseSizeVariant,
  resolveReorderItems,
} from './customerHelpers';
import type { Deal, MenuItem } from '../types/db';

function makeItem(overrides: Partial<MenuItem> & Pick<MenuItem, 'id' | 'name' | 'rate'>): MenuItem {
  return {
    category_id: 1,
    category_name: 'Karahi',
    description: null,
    badge: null,
    image_url: `/images/menu/item-${overrides.id}.jpg`,
    is_available: true,
    is_active: true,
    sort_order: overrides.id,
    ...overrides,
  };
}

test('normalizeWaPhone converts +92, 03xx, 0092 and falls back on empty', () => {
  assert.equal(normalizeWaPhone('+92 300 3099954'), '923003099954');
  assert.equal(normalizeWaPhone('0300-3099954'), '923003099954');
  assert.equal(normalizeWaPhone('00923007641905'), '923007641905');
  assert.equal(normalizeWaPhone('3003099954'), '923003099954');
  assert.equal(normalizeWaPhone(''), DEFAULT_WA_PHONE);
  assert.equal(normalizeWaPhone(null), DEFAULT_WA_PHONE);
});

test('buildWhatsAppOrderUrl encodes cart items, quantities, consistent deliveryFeeLabel, and total', () => {
  const url = buildWhatsAppOrderUrl({
    phone: '+92 300 3099954',
    cafeName: 'Cafe Qasim',
    items: [
      { name: 'Aloo Paratha', qty: 2, rate: 120 },
      { name: 'Kashmiri Chai', qty: 1, rate: 200 },
    ],
    subtotal: 440,
    deliveryFee: 50,
    deliveryFeeLabel: 'Rs 50',
    total: 490,
  });
  assert.ok(url.startsWith('https://wa.me/923003099954?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('Aloo Paratha × 2'));
  assert.ok(decoded.includes('Kashmiri Chai × 1'));
  assert.ok(decoded.includes('Delivery Fee: Rs 50'));
  assert.ok(decoded.includes('Rs 490'));

  const confirmUrl = buildWhatsAppOrderUrl({
    phone: '03003099954',
    items: [{ name: 'Chicken Karahi Half', qty: 1, rate: 900 }],
    subtotal: 900,
    deliveryFee: 0,
    deliveryFeeLabel: 'Free / Confirm on Call',
    total: 900,
  });
  const confirmDecoded = decodeURIComponent(confirmUrl.split('?text=')[1]);
  assert.ok(confirmDecoded.includes('Delivery Fee: Free / Confirm on Call'));
});

test('parseSizeVariant & groupMenuItemsByVariant pair Half/Full safely without matching Half Fry', () => {
  assert.deepEqual(parseSizeVariant('Chicken Karahi (Half)'), {
    baseName: 'Chicken Karahi',
    size: 'Half',
  });
  assert.deepEqual(parseSizeVariant('Chicken Salan (Full Plate)'), {
    baseName: 'Chicken Salan',
    size: 'Full',
  });
  assert.deepEqual(parseSizeVariant('Mutton Karahi Half'), {
    baseName: 'Mutton Karahi',
    size: 'Half',
  });
  assert.equal(parseSizeVariant('Fry Egg (Half Fry)'), null);

  const items = [
    makeItem({ id: 5, name: 'Fry Egg (Half Fry)', rate: 100, category_name: 'Nashta' }),
    makeItem({ id: 27, name: 'Chicken Karahi (Half)', rate: 900, category_name: 'Karahi' }),
    makeItem({ id: 28, name: 'Chicken Karahi (Full)', rate: 1700, category_name: 'Karahi' }),
    makeItem({ id: 10, name: 'Daal Fry (Half Plate)', rate: 150, category_name: 'Salan' }),
    makeItem({ id: 11, name: 'Daal Fry (Full Plate)', rate: 250, category_name: 'Salan' }),
    makeItem({ id: 99, name: 'Special Karahi (Half)', rate: 800, category_name: 'Karahi' }),
  ];

  const grouped = groupMenuItemsByVariant(items);
  assert.equal(grouped.length, 4);
  assert.equal(grouped[0].baseName, 'Fry Egg (Half Fry)');
  assert.equal(grouped[0].variants.length, 1);
  assert.equal(grouped[1].baseName, 'Chicken Karahi');
  assert.equal(grouped[1].variants.length, 2);
  assert.equal(grouped[1].variants[0].item.id, 27);
  assert.equal(grouped[1].variants[1].item.id, 28);
  assert.equal(grouped[2].baseName, 'Daal Fry');
  assert.equal(grouped[2].variants.length, 2);
  assert.equal(grouped[3].baseName, 'Special Karahi (Half)');
  assert.equal(grouped[3].variants.length, 1);
});

test('resolveReorderItems refreshes live prices and skips unavailable or removed items', () => {
  const liveItems = [
    makeItem({ id: 1, name: 'Aloo Paratha', rate: 130, is_available: true }),
    makeItem({ id: 2, name: 'Sold Out Item', rate: 200, is_available: false }),
  ];
  const liveDeals: Deal[] = [
    {
      id: 101,
      name: 'Family Deal',
      description: null,
      price: 2100,
      badge: 'Deal',
      image_url: '/images/deals/101.jpg',
      is_available: true,
      is_active: true,
      sort_order: 1,
    },
  ];
  const res = resolveReorderItems(
    [
      { type: 'item', id: 1, qty: 2 },
      { type: 'item', id: 2, qty: 1 },
      { type: 'item', id: 999, qty: 1 },
      { type: 'deal', id: 101, qty: 1 },
    ],
    liveItems,
    liveDeals,
    (i) => i.image_url,
    (d) => d.image_url
  );
  assert.equal(res.skippedCount, 2);
  assert.equal(res.toAdd.length, 2);
  assert.equal(res.toAdd[0].rate, 130);
  assert.equal(res.toAdd[1].rate, 2100);
});

test('getBestsellerItems and getChaiUpsellItems filter accurately', () => {
  const items = [
    makeItem({ id: 1, name: 'Aloo Paratha', rate: 120, badge: 'Bestseller', category_name: 'Nashta' }),
    makeItem({ id: 2, name: 'Chicken Paratha', rate: 220, badge: 'Special', category_name: 'Nashta' }),
    makeItem({ id: 51, name: 'Kashmiri Chai', rate: 200, category_name: 'Chai & Drinks' }),
    makeItem({ id: 52, name: 'Sweet Lassi', rate: 200, category_name: 'Chai & Drinks' }),
    makeItem({ id: 53, name: 'Mint Lemonade', rate: 150, category_name: 'Chai & Drinks' }),
    makeItem({ id: 54, name: 'Orange Juice', rate: 250, category_name: 'Chai & Drinks' }),
    makeItem({ id: 55, name: 'Cold Drink', rate: 120, category_name: 'Chai & Drinks', is_available: false }),
  ];
  assert.deepEqual(getBestsellerItems(items).map((i) => i.id), [1]);
  assert.deepEqual(getChaiUpsellItems(items, new Set([51]), 3).map((i) => i.id), [52, 53, 54]);
});
