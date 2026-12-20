import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_PUBLIC_ORIGIN,
  buildItemShareUrl,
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

test('resolveAbsoluteImageUrl and buildItemShareUrl build clean absolute URLs', () => {
  assert.equal(
    resolveAbsoluteImageUrl('/images/menu/27.jpg', 'https://cafe-qasim.uakashahassan.workers.dev'),
    'https://cafe-qasim.uakashahassan.workers.dev/images/menu/27.jpg'
  );
  assert.equal(
    buildItemShareUrl('item', 27, 'https://cafe-qasim.uakashahassan.workers.dev'),
    'https://cafe-qasim.uakashahassan.workers.dev/share/item/27'
  );
  assert.equal(
    buildItemShareUrl('deal', 101),
    `${DEFAULT_PUBLIC_ORIGIN}/share/deal/101`
  );
  assert.equal(resolveAbsoluteImageUrl('data:image/png;base64,abc'), null);
  assert.equal(resolveAbsoluteImageUrl('   '), null);
  assert.equal(resolveAbsoluteImageUrl(null), null);
});

test('buildItemWhatsAppMessage appends /share/item/:id at the end instead of raw image URL', () => {
  const res = buildItemWhatsAppMessage(
    {
      type: 'item',
      id: 27,
      name: 'Chicken Karahi',
      sizeLabel: 'Half',
      unitRate: 900,
      qty: 1,
      categoryLabel: 'Karahi',
      imageUrl: '/images/menu/item-27-chicken-karahi-half.jpg',
    },
    { cafe_name: 'Cafe Qasim', min_order: 200, delivery_fee: 0 },
    'https://cafe-qasim.uakashahassan.workers.dev'
  );

  assert.equal(res.belowMinOrder, false);
  assert.equal(res.minOrder, 200);
  assert.equal(res.remainingForMin, 0);
  assert.equal(res.shareUrl, 'https://cafe-qasim.uakashahassan.workers.dev/share/item/27');
  assert.match(res.message, /Assalam-o-Alaikum Cafe Qasim! Mujhe ye order karna hai:/);
  assert.match(res.message, /• Item: Chicken Karahi/);
  assert.match(res.message, /• Size: Half/);
  assert.match(res.message, /• Quantity: 1/);
  assert.match(res.message, /• Price: Rs 900/);
  assert.match(res.message, /• Category: Karahi/);
  assert.match(res.message, /Delivery: Free \/ Confirm on Call/);
  assert.doesNotMatch(res.message, /• Tasveer:/);
  assert.ok(res.message.endsWith('https://cafe-qasim.uakashahassan.workers.dev/share/item/27'));
  assert.doesNotMatch(res.message, /Note: Minimum order/);
});

test('buildItemWhatsAppMessage keeps minimum order note when single item is below Rs 200', () => {
  const below = buildItemWhatsAppMessage(
    {
      type: 'item',
      id: 1,
      name: 'Aloo Paratha',
      unitRate: 120,
      qty: 1,
      categoryLabel: 'Nashta',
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
  assert.ok(below.message.endsWith('https://cafe-qasim.uakashahassan.workers.dev/share/item/1'));

  const above = buildItemWhatsAppMessage(
    {
      type: 'item',
      id: 1,
      name: 'Aloo Paratha',
      unitRate: 120,
      qty: 2,
      categoryLabel: 'Nashta',
      imageUrl: '/images/menu/1.jpg',
    },
    { cafe_name: 'Cafe Qasim', min_order: 0, delivery_fee: 50 },
    'https://cafe-qasim.uakashahassan.workers.dev'
  );

  assert.equal(above.belowMinOrder, false);
  assert.match(above.message, /• Price: Rs 240 \(Rs 120 × 2\)/);
  assert.doesNotMatch(above.message, /Note: Minimum order/);
});

test('buildItemWhatsAppWaMeUrl builds encoded wa.me link with share/deal URL and Full size variant', () => {
  const { waUrl } = buildItemWhatsAppWaMeUrl(
    {
      type: 'deal',
      id: 101,
      name: 'Family Deal',
      unitRate: 1999,
      qty: 1,
      categoryLabel: 'Khaas Deal',
      imageUrl: '/images/deals/deal-101-family-deal.jpg',
    },
    { cafe_name: 'Cafe Qasim', phone_1: '0300 3099954', min_order: 200, delivery_fee: 0 },
    'https://cafe-qasim.uakashahassan.workers.dev'
  );

  assert.ok(waUrl.startsWith('https://wa.me/923003099954?text='));
  const decoded = decodeURIComponent(waUrl.split('?text=')[1]);
  assert.ok(decoded.includes('Family Deal'));
  assert.ok(decoded.includes('Rs 1,999'));
  assert.ok(decoded.endsWith('https://cafe-qasim.uakashahassan.workers.dev/share/deal/101'));
});
