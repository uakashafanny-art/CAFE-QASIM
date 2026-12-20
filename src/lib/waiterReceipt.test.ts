import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_WA_PHONE } from './customerHelpers';
import {
  buildCustomerDirectReceiptWhatsAppUrl,
  buildCustomerReceiptText,
  buildReceiptCanvasModel,
  buildWaiterReceiptText,
  buildWaiterWhatsAppUrl,
  detectOrderTypeLabel,
  resolveWaiterWhatsAppPhone,
  shareReceiptFileViaWebShare,
} from './waiterReceipt';
import type { Order, Settings } from '../types/db';

const baseSettings: Settings = {
  id: 1,
  cafe_name: 'Cafe Qasim',
  phone_1: '0300 3099954',
  phone_2: '',
  waiter_whatsapp_phone: '',
  address: 'Mazhar Farid Colony, Sadiqabad',
  timings_text: '7 AM - 12 AM',
  receipt_footer: 'Shukriya!',
  delivery_fee: 50,
  min_order: 200,
  online_orders_enabled: true,
  paper_width_mm: 80,
};

const sampleOrder: Order = {
  id: 'ord-test-1',
  order_no: 1042,
  source: 'online',
  status: 'preparing',
  payment_method: 'cash',
  payment_status: 'pending',
  customer_name: 'Ali Raza',
  customer_phone: '0300-1234567',
  customer_address: 'Table: 4',
  note: '[DINE-IN TABLE] Kam mirch',
  subtotal: 950,
  discount: 50,
  delivery_fee: 0,
  total: 900,
  amount_received: null,
  change_given: null,
  cancel_reason: null,
  cancelled_by: null,
  cancelled_at: null,
  created_by: null,
  updated_by: null,
  business_date: '2026-12-19',
  created_at: '2026-12-19T08:00:00.000Z',
  updated_at: '2026-12-19T08:05:00.000Z',
  items: [
    {
      id: 1,
      order_id: 'ord-test-1',
      item_type: 'item',
      menu_item_id: 11,
      deal_id: null,
      name_snapshot: 'Chicken Karahi Half',
      rate_snapshot: 850,
      quantity: 1,
      line_total: 850,
    },
    {
      id: 2,
      order_id: 'ord-test-1',
      item_type: 'item',
      menu_item_id: 22,
      deal_id: null,
      name_snapshot: 'Special Chai',
      rate_snapshot: 100,
      quantity: 1,
      line_total: 100,
    },
  ],
};

describe('waiterReceipt & customer receipt sharing', () => {
  it('prioritizes waiter_whatsapp_phone, falls back to phone_1, then DEFAULT_WA_PHONE', () => {
    assert.equal(
      resolveWaiterWhatsAppPhone({ waiter_whatsapp_phone: '0301 5556677', phone_1: '0300 3099954' }),
      '923015556677'
    );
    assert.equal(
      resolveWaiterWhatsAppPhone({ waiter_whatsapp_phone: '+92 312 9998877', phone_1: '0300 3099954' }),
      '923129998877'
    );
    assert.equal(
      resolveWaiterWhatsAppPhone({ waiter_whatsapp_phone: '', phone_1: '0300 3099954' }),
      '923003099954'
    );
    assert.equal(
      resolveWaiterWhatsAppPhone({ waiter_whatsapp_phone: '123', phone_1: '0300 3099954' }),
      '923003099954'
    );
    assert.equal(
      resolveWaiterWhatsAppPhone({ waiter_whatsapp_phone: '', phone_1: '' }),
      DEFAULT_WA_PHONE
    );
  });

  it('detects order type labels accurately', () => {
    assert.equal(
      detectOrderTypeLabel({ source: 'online', note: '[TAKEAWAY]', customer_address: 'Takeaway' }),
      'Takeaway'
    );
    assert.equal(
      detectOrderTypeLabel({ source: 'online', note: '', customer_address: 'Table: 7' }),
      'Table 7'
    );
    assert.equal(
      detectOrderTypeLabel({ source: 'online', note: '[DINE-IN TABLE]', customer_address: null }),
      'Dine-in Table'
    );
    assert.equal(
      detectOrderTypeLabel({ source: 'counter', note: null, customer_address: null }),
      'Counter POS'
    );
    assert.equal(
      detectOrderTypeLabel({ source: 'online', note: null, customer_address: 'Street 5' }),
      'Delivery'
    );
  });

  it('builds waiter WhatsApp text and wa.me URL cleanly with status, PKT time and receipt link', () => {
    const text = buildWaiterReceiptText(
      sampleOrder,
      baseSettings,
      'https://cafe-qasim.uakashahassan.workers.dev'
    );
    assert.match(text, /Cafe Qasim — Order #1042/);
    assert.match(text, /Status: Confirmed \/ Preparing/);
    assert.match(text, /Type: Table 4/);
    assert.match(text, /Chicken Karahi Half × 1/);
    assert.match(text, /Special Chai × 1/);
    assert.match(text, /Subtotal: Rs 950/);
    assert.match(text, /Discount: -Rs 50/);
    assert.match(text, /Total: Rs 900/);
    assert.match(
      text,
      /Receipt Link: https:\/\/cafe-qasim\.uakashahassan\.workers\.dev\/admin\/orders\/ord-test-1/
    );

    const url = buildWaiterWhatsAppUrl(
      sampleOrder,
      {
        ...baseSettings,
        waiter_whatsapp_phone: '0302 1112233',
      },
      'https://cafe-qasim.uakashahassan.workers.dev'
    );
    assert.ok(url.startsWith('https://wa.me/923021112233?text='));
    const decoded = decodeURIComponent(url.split('?text=')[1]);
    assert.ok(decoded.includes('Order #1042'));
    assert.ok(decoded.includes('Receipt Link:'));
  });

  it('normalises customer phone (03xx -> 923xx) and builds customer direct WhatsApp URL with full detail + track link', () => {
    const text = buildCustomerReceiptText(
      sampleOrder,
      baseSettings,
      'https://cafe-qasim.uakashahassan.workers.dev'
    );
    assert.match(text, /Assalam-o-Alaikum Ali Raza!/);
    assert.match(text, /Order #1042/);
    assert.match(text, /Status: Confirmed \/ Preparing/);
    assert.match(text, /Time \(PKT\):/);
    assert.match(text, /Chicken Karahi Half × 1 = Rs 850/);
    assert.match(text, /Subtotal: Rs 950/);
    assert.match(text, /Delivery Fee: Free \(Rs 0\)/);
    assert.match(text, /Total: Rs 900/);
    assert.match(
      text,
      /Order \/ Receipt Link: https:\/\/cafe-qasim\.uakashahassan\.workers\.dev\/track\?orderNo=1042&phone=0300-1234567/
    );

    const directUrl = buildCustomerDirectReceiptWhatsAppUrl(
      sampleOrder,
      baseSettings,
      'https://cafe-qasim.uakashahassan.workers.dev'
    );
    assert.ok(directUrl && directUrl.startsWith('https://wa.me/923001234567?text='));

    const missingPhoneUrl = buildCustomerDirectReceiptWhatsAppUrl(
      { ...sampleOrder, customer_phone: '' },
      baseSettings
    );
    assert.equal(missingPhoneUrl, null);
  });

  it('builds complete canvas receipt model with status, PKT time, subtotal, delivery, total, and payment', () => {
    const model = buildReceiptCanvasModel(sampleOrder, baseSettings);
    assert.equal(model.title, 'CAFE QASIM');
    assert.match(model.subtitle, /Mazhar Farid Colony/);
    assert.equal(model.orderNoLine, 'ORDER #1042');
    assert.equal(model.orderTypeLabel, 'Table 4');
    assert.equal(model.statusText, 'Confirmed / Preparing');
    assert.equal(model.items.length, 2);
    assert.equal(model.subtotalText, 'Rs 950');
    assert.equal(model.discountText, '-Rs 50');
    assert.equal(model.deliveryText, 'Free (Rs 0)');
    assert.equal(model.totalText, 'Rs 900');
    assert.equal(model.paymentText, 'Cash on Delivery (COD)');
    assert.equal(model.footer, 'Shukriya!');
  });

  it('shares PNG receipt file via Web Share API when navigator.canShare supports files', async () => {
    let capturedData: ShareData | null = null;
    const fakeBlob = new Blob(['fake-png-bytes'], { type: 'image/png' });

    const outcome = await shareReceiptFileViaWebShare({
      order: sampleOrder,
      settings: baseSettings,
      recipient: 'customer',
      baseOrigin: 'https://cafe-qasim.uakashahassan.workers.dev',
      renderPngFn: async () => fakeBlob,
      navigatorLike: {
        canShare: (data) => Boolean(data.files && data.files.length === 1),
        share: async (data) => {
          capturedData = data;
        },
      },
    });

    assert.equal(outcome.status, 'shared');
    assert.equal(outcome.filename, 'cafe-qasim-receipt-1042.png');
    assert.ok(capturedData);
    const shared = capturedData as ShareData;
    assert.equal(shared.files?.length, 1);
    assert.equal(shared.files?.[0]?.name, 'cafe-qasim-receipt-1042.png');
    assert.equal(shared.files?.[0]?.type, 'image/png');
    assert.match(shared.text ?? '', /Order #1042/);
    assert.match(shared.text ?? '', /Chicken Karahi Half/);
    assert.match(shared.text ?? '', /Total: Rs 900/);
    assert.match(shared.text ?? '', /Status: Confirmed \/ Preparing/);
    assert.match(shared.text ?? '', /Time \(PKT\):/);
  });

  it('treats user AbortError cancellation cleanly without error', async () => {
    const fakeBlob = new Blob(['fake-png-bytes'], { type: 'image/png' });

    const outcome = await shareReceiptFileViaWebShare({
      order: sampleOrder,
      settings: baseSettings,
      recipient: 'waiter',
      renderPngFn: async () => fakeBlob,
      navigatorLike: {
        canShare: () => true,
        share: async () => {
          const err = new Error('Share cancelled by user');
          err.name = 'AbortError';
          throw err;
        },
      },
    });

    assert.deepEqual(outcome, {
      status: 'cancelled',
      filename: 'cafe-qasim-receipt-1042.png',
    });
  });

  it('returns unsupported with Roman Urdu guidance pointing to Direct WhatsApp when file share is unavailable (never auto-downloading)', async () => {
    const fakeBlob = new Blob(['fake-png-bytes'], { type: 'image/png' });

    const noShareApi = await shareReceiptFileViaWebShare({
      order: sampleOrder,
      settings: baseSettings,
      recipient: 'customer',
      renderPngFn: async () => fakeBlob,
      navigatorLike: {},
    });
    assert.equal(noShareApi.status, 'unsupported');
    if (noShareApi.status === 'unsupported') {
      assert.match(noShareApi.reason, /Customer ko Direct WhatsApp/);
    }

    const canShareFalse = await shareReceiptFileViaWebShare({
      order: sampleOrder,
      settings: baseSettings,
      recipient: 'waiter',
      renderPngFn: async () => fakeBlob,
      navigatorLike: {
        canShare: () => false,
        share: async () => {
          throw new Error('Should not be called');
        },
      },
    });
    assert.equal(canShareFalse.status, 'unsupported');
    if (canShareFalse.status === 'unsupported') {
      assert.match(canShareFalse.reason, /Waiter ko Direct WhatsApp/);
    }
  });
});

