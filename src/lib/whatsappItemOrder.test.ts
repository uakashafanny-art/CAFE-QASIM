import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PUBLIC_ORIGIN,
  buildItemWhatsAppMessage,
  buildItemWhatsAppWaMeUrl,
  resolveAbsoluteImageUrl,
  resolveCafeWhatsAppPhone,
} from './whatsappItemOrder';

test('resolveCafeWhatsAppPhone uses settings.phone_1 and falls back to 923003099954', () => {
  assert.equal(resolveCafeWhatsAppPhone({ phone_1: '0301 5556677' }), '923015556677');
  assert.equal(resolveCafeWhatsAppPhone({ phone_1: '+92 300 3099954' }), '923003099954');
  assert.equal(resolveCafeWhatsAppPhone({ phone_1: '' }), '923003099954');
  assert.equal(resolveCafeWhatsAppPhone(null), '923003099954');
});

test('resolveAbsoluteImageUrl builds absolute URLs for relative paths and preserves https URLs', () => {
  assert.equal(
    resolveAbsoluteImageUrl('/images/menu/27.jpg', 'https://cafe-qasim.uakashahassan.workers.dev'),
    'https://cafe-qasim.uakashahassan.workers.dev/images/menu/27.jpg'
  );
  assert.equal(
    resolveAbsoluteImageUrl('images/deals/101.jpg'),
    `${DEFAULT_PUBLIC_ORIGIN}/images/deals/101.jpg`
  );
  assert.equal(
    resolveAbsoluteImageUrl('https://cdn.example.com/karahi.jpg'),
    'https://cdn.example.com/karahi.jpg'
  );
  assert.equal(resolveAbsoluteImageUrl('data:image/png;base64,abc'), null);
  assert.equal(resolveAbsoluteImageUrl('   '), null);
  assert.equal(resolveAbsoluteImageUrl(null), null);
});

test('buildItemWhatsAppMessage formats item, Half/Full size, price, category, and absolute image URL', () => {
  const res = buildItemWhatsAppMessage(
    {
      type: 'item',
      id: 27,
      name: 'Chicken Karahi',
      sizeLabel: 'Half',
      unitRate: 900,
      qty: 1,
      categoryLabel: 'Karahi',
      imageUrl: '/images/menu/27.jpg',
    },
    { cafe_name: 'Cafe Qasim', min_order: 200, delivery_fee: 0 },
    'https://cafe-qasim.uakashahassan.workers.dev'
  );

  assert.equal(res.belowMinOrder, false);
  assert.equal(res.minOrder, 200);
  assert.equal(res.remainingForMin, 0);
  assert.match(res.message, /Assalam-o-Alaikum Cafe Qasim! Mujhe ye order karna hai:/);
  assert.match(res.message, /• Item: Chicken Karahi/);
  assert.match(res.message, /• Size: Half/);
  assert.match(res.message, /• Quantity: 1/);
  assert.match(res.message, /• Price: Rs 900/);
  assert.match(res.message, /• Category: Karahi/);
  assert.match(
    res.message,
    /• Tasveer: https:\/\/cafe-qasim\.uakashahassan\.workers\.dev\/images\/menu\/27\.jpg/
  );
  assert.match(res.message, /Delivery: Free \/ Confirm on Call/);
  assert.doesNotMatch(res.message, /Note: Minimum order/);
});

test('buildItemWhatsAppMessage includes minimum order note when single item is below Rs 200', () => {
  const below = buildItemWhatsAppMessage(
    {
      type: 'item',
      id: 1,
      name: 'Aloo Paratha',
      unitRate: 120,
      qty: 1,
      categoryLabel: 'Paratha',
      imageUrl: '/images/menu/1.jpg',
    },
    { cafe_name: 'Cafe Qasim', min_order: 0, delivery_fee: 50 },
    'https://cafe-qasim.uakashahassan.workers.dev'
  );

  assert.equal(below.belowMinOrder, true);
  assert.equal(below.minOrder, 200);
  assert.equal(below.remainingForMin, 80);
  assert.match(
    below.message,
    /Note: Minimum order Rs 200 hai — main mazeed Rs 80 ke items add kar sakta\/sakti hoon\./
  );

  // Ordering qty 2 (Rs 240) satisfies Rs 200 minimum
  const above = buildItemWhatsAppMessage(
    {
      type: 'item',
      id: 1,
      name: 'Aloo Paratha',
      unitRate: 120,
      qty: 2,
      categoryLabel: 'Paratha',
      imageUrl: '/images/menu/1.jpg',
    },
    { cafe_name: 'Cafe Qasim', min_order: 0, delivery_fee: 50 },
    'https://cafe-qasim.uakashahassan.workers.dev'
  );

  assert.equal(above.belowMinOrder, false);
  assert.match(above.message, /• Price: Rs 240 \(Rs 120 × 2\)/);
  assert.doesNotMatch(above.message, /Note: Minimum order/);
});

test('buildItemWhatsAppWaMeUrl builds encoded wa.me link with phone and Full size variant', () => {
  const { waUrl } = buildItemWhatsAppWaMeUrl(
    {
      type: 'item',
      id: 28,
      name: 'Chicken Karahi',
      sizeLabel: 'Full',
      unitRate: 1700,
      qty: 1,
      categoryLabel: 'Karahi',
      imageUrl: '/images/menu/28.jpg',
    },
    { cafe_name: 'Cafe Qasim', phone_1: '0300 3099954', min_order: 200, delivery_fee: 0 },
    'https://cafe-qasim.uakashahassan.workers.dev'
  );

  assert.ok(waUrl.startsWith('https://wa.me/923003099954?text='));
  const decoded = decodeURIComponent(waUrl.split('?text=')[1]);
  assert.ok(decoded.includes('Chicken Karahi'));
  assert.ok(decoded.includes('Size: Full'));
  assert.ok(decoded.includes('Rs 1,700'));
  assert.ok(decoded.includes('https://cafe-qasim.uakashahassan.workers.dev/images/menu/28.jpg'));
});
