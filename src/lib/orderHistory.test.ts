import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LAST_ORDER_STORAGE_KEY } from './customerHelpers';
import {
  LEGACY_ORDER_ID,
  ORDER_HISTORY_STORAGE_KEY,
  clearOrderHistory,
  loadOrderHistory,
  migrateLegacyLastOrder,
  orderHistoryEntryToOrder,
  saveOrderToHistory,
  updateOrderHistoryStatus,
  type StorageLike,
} from './orderHistory';
import type { Deal, MenuItem } from '../types/db';

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

const sampleItems: MenuItem[] = [
  {
    id: 1,
    category_id: 1,
    category_name: 'Karahi',
    name: 'Chicken Karahi Half',
    description: null,
    rate: 850,
    badge: null,
    image_url: null,
    is_available: true,
    is_active: true,
    sort_order: 1,
  },
  {
    id: 2,
    category_id: 2,
    category_name: 'Chai & Drinks',
    name: 'Doodh Patti',
    description: null,
    rate: 100,
    badge: null,
    image_url: null,
    is_available: true,
    is_active: true,
    sort_order: 2,
  },
];

const sampleDeals: Deal[] = [
  {
    id: 10,
    name: 'Family Deal',
    description: 'Full karahi + drinks',
    price: 2200,
    badge: 'Deal',
    image_url: null,
    is_available: true,
    is_active: true,
    sort_order: 1,
  },
];

describe('orderHistory', () => {
  it('saves orders newest-first and deduplicates by orderNo', () => {
    const storage = createMemoryStorage();
    saveOrderToHistory(
      {
        orderNo: 101,
        createdAt: '2026-12-18T10:00:00.000Z',
        orderType: 'delivery',
        phone: '03003099954',
        total: 950,
        items: [{ type: 'item', id: 1, name: 'Chicken Karahi Half', qty: 1, rate: 850 }],
      },
      storage
    );
    saveOrderToHistory(
      {
        orderNo: 102,
        createdAt: '2026-12-19T08:00:00.000Z',
        orderType: 'takeaway',
        phone: '03003099954',
        total: 200,
        items: [{ type: 'item', id: 2, name: 'Doodh Patti', qty: 2, rate: 100 }],
      },
      storage
    );
    // Re-save orderNo 101 with newer timestamp — should NOT duplicate
    saveOrderToHistory(
      {
        orderNo: 101,
        createdAt: '2026-12-19T09:00:00.000Z',
        orderType: 'delivery',
        phone: '03003099954',
        total: 950,
        items: [{ type: 'item', id: 1, name: 'Chicken Karahi Half', qty: 1, rate: 850 }],
      },
      storage
    );

    const list = loadOrderHistory(storage);
    assert.equal(list.length, 2);
    assert.equal(list[0].orderNo, 101);
    assert.equal(list[1].orderNo, 102);
  });

  it('migrates legacy last_order once, resolves live names/prices, and avoids duplicates', () => {
    const storage = createMemoryStorage({
      [LAST_ORDER_STORAGE_KEY]: JSON.stringify([
        { type: 'item', id: 1, qty: 1 },
        { type: 'deal', id: 10, qty: 1 },
      ]),
    });

    const first = migrateLegacyLastOrder({ storage });
    assert.equal(first.length, 1);
    assert.equal(first[0].id, LEGACY_ORDER_ID);
    assert.equal(first[0].isLegacy, true);
    assert.equal(first[0].items[0].name, 'Item #1');

    // Second call with live menu enriches names/prices without duplicating
    const enriched = migrateLegacyLastOrder({
      liveItems: sampleItems,
      liveDeals: sampleDeals,
      storage,
    });
    assert.equal(enriched.length, 1);
    assert.equal(enriched[0].items[0].name, 'Chicken Karahi Half');
    assert.equal(enriched[0].items[1].name, 'Family Deal');
    assert.equal(enriched[0].total, 3050);

    // Third call stays idempotent
    const third = migrateLegacyLastOrder({
      liveItems: sampleItems,
      liveDeals: sampleDeals,
      storage,
    });
    assert.equal(third.length, 1);
  });

  it('skips migrating legacy last_order if an identical real order already exists', () => {
    const storage = createMemoryStorage({
      [LAST_ORDER_STORAGE_KEY]: JSON.stringify([{ type: 'item', id: 2, qty: 2 }]),
    });

    saveOrderToHistory(
      {
        orderNo: 55,
        createdAt: '2026-12-19T05:00:00.000Z',
        orderType: 'delivery',
        phone: '03003099954',
        total: 200,
        items: [{ type: 'item', id: 2, name: 'Doodh Patti', qty: 2, rate: 100 }],
      },
      storage
    );

    const list = migrateLegacyLastOrder({ liveItems: sampleItems, liveDeals: sampleDeals, storage });
    assert.equal(list.length, 1);
    assert.equal(list[0].orderNo, 55);
  });

  it('clears history without resurrecting legacy last_order on next migration check', () => {
    const storage = createMemoryStorage({
      [LAST_ORDER_STORAGE_KEY]: JSON.stringify([{ type: 'item', id: 1, qty: 1 }]),
    });
    migrateLegacyLastOrder({ liveItems: sampleItems, liveDeals: sampleDeals, storage });
    assert.equal(loadOrderHistory(storage).length, 1);

    clearOrderHistory(storage);
    assert.equal(loadOrderHistory(storage).length, 0);

    const afterClear = migrateLegacyLastOrder({ liveItems: sampleItems, liveDeals: sampleDeals, storage });
    assert.equal(afterClear.length, 0);
  });

  it('handles corrupt localStorage JSON safely', () => {
    const storage = createMemoryStorage({
      [ORDER_HISTORY_STORAGE_KEY]: '{not-valid-json',
    });
    assert.deepEqual(loadOrderHistory(storage), []);
  });

  it('updates saved order status in-place and reports whether status changed', () => {
    const storage = createMemoryStorage();
    saveOrderToHistory(
      {
        orderNo: 205,
        createdAt: '2026-12-19T08:00:00.000Z',
        orderType: 'delivery',
        phone: '03003099954',
        subtotal: 850,
        deliveryFee: 50,
        total: 900,
        status: 'new',
        items: [{ type: 'item', id: 1, name: 'Chicken Karahi Half', qty: 1, rate: 850 }],
      },
      storage
    );

    const first = updateOrderHistoryStatus(205, 'preparing', { storage, emit: false });
    assert.equal(first.changed, true);
    assert.equal(first.previousStatus, 'new');
    assert.equal(first.entries[0].status, 'preparing');
    assert.ok(first.entries[0].statusUpdatedAt);

    const second = updateOrderHistoryStatus(205, 'preparing', { storage, emit: false });
    assert.equal(second.changed, false);
  });

  it('converts history entries into Order objects with loyalty discount and order type tags', () => {
    const storage = createMemoryStorage();
    const entries = saveOrderToHistory(
      {
        orderNo: 301,
        createdAt: '2026-12-19T09:00:00.000Z',
        orderType: 'takeaway',
        phone: '03001112233',
        customerName: 'Bilal',
        subtotal: 1000,
        deliveryFee: 0,
        discount: 100,
        loyaltyPointsRedeemed: 200,
        total: 900,
        status: 'delivered',
        items: [{ type: 'item', id: 1, name: 'Chicken Karahi Half', qty: 1, rate: 1000 }],
      },
      storage
    );

    const order = orderHistoryEntryToOrder(entries[0]);
    assert.equal(order.order_no, 301);
    assert.equal(order.customer_name, 'Bilal');
    assert.equal(order.subtotal, 1000);
    assert.equal(order.discount, 100);
    assert.equal(order.delivery_fee, 0);
    assert.equal(order.total, 900);
    assert.equal(order.payment_status, 'paid');
    assert.match(order.note ?? '', /\[TAKEAWAY\]/);
    assert.match(order.note ?? '', /\[LOYALTY: -200 pts = -Rs 100\]/);
    assert.equal(order.items?.[0].name_snapshot, 'Chicken Karahi Half');
    assert.equal(order.items?.[0].line_total, 1000);
  });
});
