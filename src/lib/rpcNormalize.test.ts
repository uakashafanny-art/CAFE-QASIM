import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDashboardToday,
  normalizeExpectedCash,
  normalizeReportDaily,
  normalizeReportSummary,
  normalizeReportTopItems,
  unwrapSingleRpc,
} from './rpcNormalize';

test('unwrapSingleRpc handles object, array, and null', () => {
  assert.deepEqual(unwrapSingleRpc({ a: 1 }), { a: 1 });
  assert.deepEqual(unwrapSingleRpc([{ a: 2 }]), { a: 2 });
  assert.equal(unwrapSingleRpc([]), null);
  assert.equal(unwrapSingleRpc(null), null);
});

test('normalizeDashboardToday safely coerces null top_items, array rows, and string numerics', () => {
  const res = normalizeDashboardToday([
    {
      counter_sales: '1500',
      online_sales: null,
      total_sales: '1500',
      orders_count: '3',
      new_online_orders: 1,
      expenses_total: '200',
      net_profit: '1300',
      top_items: null,
    },
  ]);

  assert.equal(res.counter_sales, 1500);
  assert.equal(res.online_sales, 0);
  assert.equal(res.orders_count, 3);
  assert.equal(res.net_profit, 1300);
  assert.deepEqual(res.top_items, []);
});

test('normalizeReportSummary and normalizeReportDaily coerce Postgres numeric strings', () => {
  const summary = normalizeReportSummary({
    counter_sales: '2000',
    online_sales: '1200',
    total_sales: '3200',
    counter_orders: '4',
    online_orders: '2',
    cancelled_orders: '1',
    online_pending_value: '500',
    expenses_total: '700',
    net_profit: '2500',
  });
  assert.equal(summary.total_sales, 3200);
  assert.equal(summary.net_profit, 2500);

  const daily = normalizeReportDaily([
    { day: '2026-12-16', counter_sales: '1000', online_sales: '500', expenses: '100' },
  ]);
  assert.deepEqual(daily, [
    { day: '2026-12-16', counter_sales: 1000, online_sales: 500, expenses: 100 },
  ]);

  assert.deepEqual(normalizeReportTopItems(null), []);
});

test('normalizeExpectedCash handles scalar, object, and array formats', () => {
  assert.equal(normalizeExpectedCash(4500), 4500);
  assert.equal(normalizeExpectedCash('4500'), 4500);
  assert.equal(normalizeExpectedCash([{ expected_cash: '3200' }]), 3200);
  assert.equal(normalizeExpectedCash({ closing_expected: 2100 }), 2100);
});
