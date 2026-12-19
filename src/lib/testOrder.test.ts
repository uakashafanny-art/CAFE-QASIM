import assert from 'node:assert/strict';
import test from 'node:test';
import type { Order } from '../types/db';
import {
  computeHourlyBreakdown,
  computePaymentBreakdown,
  computeReportDaily,
  computeReportSummary,
  computeTopItems,
} from './calculations';
import {
  TEST_ORDER_TAG,
  applyTestTagToNote,
  excludeTestOrders,
  isTestOrder,
  onlyTestOrders,
} from './testOrder';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o-1',
    order_no: 101,
    source: 'counter',
    status: 'completed',
    payment_method: 'cash',
    payment_status: 'paid',
    customer_name: null,
    customer_phone: null,
    customer_address: null,
    note: null,
    subtotal: 500,
    discount: 0,
    delivery_fee: 0,
    total: 500,
    amount_received: null,
    change_given: null,
    cancel_reason: null,
    cancelled_by: null,
    cancelled_at: null,
    created_by: null,
    updated_by: null,
    business_date: '2026-12-19',
    created_at: '2026-12-19T10:00:00+05:00',
    updated_at: '2026-12-19T10:00:00+05:00',
    items: [
      {
        id: 1,
        order_id: 'o-1',
        item_type: 'item',
        menu_item_id: 1,
        deal_id: null,
        name_snapshot: 'Chicken Karahi Half',
        rate_snapshot: 500,
        quantity: 1,
        line_total: 500,
      },
    ],
    ...overrides,
  };
}

test('isTestOrder detects both is_test column and [TEST] note tag', () => {
  assert.equal(isTestOrder(makeOrder()), false);
  assert.equal(isTestOrder(makeOrder({ is_test: true })), true);
  assert.equal(isTestOrder(makeOrder({ note: '[TEST] checking printer' })), true);
  assert.equal(isTestOrder(makeOrder({ note: 'extra chutney [test]' })), true);
  assert.equal(isTestOrder(makeOrder({ note: 'Kam mirch please' })), false);
});

test('applyTestTagToNote adds and removes [TEST] cleanly without duplicates', () => {
  assert.equal(applyTestTagToNote('', true), TEST_ORDER_TAG);
  assert.equal(applyTestTagToNote('Kam mirch', true), '[TEST] Kam mirch');
  assert.equal(applyTestTagToNote('[TEST] Kam mirch', true), '[TEST] Kam mirch');
  assert.equal(applyTestTagToNote('[TEST] Kam mirch', false), 'Kam mirch');
  assert.equal(applyTestTagToNote('[TEST]', false), null);
});

test('report calculations exclude test orders while keeping real sales accurate', () => {
  const realCounter = makeOrder({ id: 'r-1', order_no: 1, total: 500, subtotal: 500 });
  const realOnline = makeOrder({
    id: 'r-2',
    order_no: 2,
    source: 'online',
    status: 'delivered',
    subtotal: 300,
    delivery_fee: 50,
    total: 350,
    items: [
      {
        id: 2,
        order_id: 'r-2',
        item_type: 'item',
        menu_item_id: 2,
        deal_id: null,
        name_snapshot: 'Special Chai',
        rate_snapshot: 150,
        quantity: 2,
        line_total: 300,
      },
    ],
  });
  const taggedTest = makeOrder({
    id: 't-1',
    order_no: 3,
    note: '[TEST] dummy order',
    subtotal: 9999,
    total: 9999,
    items: [
      {
        id: 3,
        order_id: 't-1',
        item_type: 'item',
        menu_item_id: 99,
        deal_id: null,
        name_snapshot: 'Test Item',
        rate_snapshot: 9999,
        quantity: 1,
        line_total: 9999,
      },
    ],
  });
  const flagTest = makeOrder({
    id: 't-2',
    order_no: 4,
    is_test: true,
    subtotal: 4000,
    total: 4000,
  });

  const all = [realCounter, realOnline, taggedTest, flagTest];
  assert.equal(excludeTestOrders(all).length, 2);
  assert.equal(onlyTestOrders(all).length, 2);

  const summary = computeReportSummary(all, []);
  assert.equal(summary.counter_sales, 500);
  assert.equal(summary.online_sales, 350);
  assert.equal(summary.total_sales, 850);
  assert.equal(summary.counter_orders, 1);
  assert.equal(summary.online_orders, 1);

  const daily = computeReportDaily(all, []);
  assert.equal(daily.length, 1);
  assert.equal(daily[0].counter_sales + daily[0].online_sales, 850);

  const top = computeTopItems(all, 10);
  assert.equal(top.some((t) => t.name === 'Test Item'), false);

  const byPay = computePaymentBreakdown(all);
  assert.equal(byPay.reduce((s, x) => s + x.total, 0), 850);

  const byHour = computeHourlyBreakdown(all);
  assert.equal(byHour.reduce((s, x) => s + x.sales, 0), 850);
});
