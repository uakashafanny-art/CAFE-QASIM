import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePosTotals,
  isValidOnlineStatusTransition,
  getNextOnlineStatus,
  computeReportSummary,
  buildReportsCsv,
  normalizeOrderMoney,
  computePaymentBreakdown,
  computeHourlyBreakdown,
} from './calculations';
import { validateCheckoutInput, normalizePkPhone, isValidPkMobile } from './validators';
import type { Order, Expense } from '../types/db';

test('calculatePosTotals computes subtotal, amount discount, delivery, and change correctly', () => {
  const res = calculatePosTotals({
    items: [
      { rate: 120, qty: 2 },
      { rate: 200, qty: 1 },
    ],
    discountType: 'amount',
    discountValue: 40,
    deliveryFee: 50,
    amountReceived: 500,
  });

  assert.equal(res.subtotal, 440);
  assert.equal(res.discount, 40);
  assert.equal(res.deliveryFee, 50);
  assert.equal(res.total, 450);
  assert.equal(res.changeGiven, 50);
});

test('calculatePosTotals clamps percent discount and handles null amountReceived', () => {
  const res = calculatePosTotals({
    items: [{ rate: 1000, qty: 1 }],
    discountType: 'percent',
    discountValue: 15,
    deliveryFee: 0,
    amountReceived: null,
  });

  assert.equal(res.discount, 150);
  assert.equal(res.total, 850);
  assert.equal(res.changeGiven, null);
});

test('online status transitions strictly follow new -> preparing -> ready -> out_for_delivery -> delivered', () => {
  assert.equal(getNextOnlineStatus('new'), 'preparing');
  assert.equal(getNextOnlineStatus('preparing'), 'ready');
  assert.equal(getNextOnlineStatus('ready'), 'out_for_delivery');
  assert.equal(getNextOnlineStatus('out_for_delivery'), 'delivered');
  assert.equal(getNextOnlineStatus('delivered'), null);
  assert.equal(isValidOnlineStatusTransition('new', 'delivered'), false);
  assert.equal(isValidOnlineStatusTransition('new', 'preparing'), true);
});

test('validateCheckoutInput rejects invalid fields and normalizes PK phone numbers', () => {
  assert.equal(normalizePkPhone('+92 300 3099954'), '03003099954');
  const bad = validateCheckoutInput({
    customer_name: 'A',
    customer_phone: '12345',
    customer_address: 'abc',
  });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.customer_name);
  assert.ok(bad.errors.customer_phone);
  assert.ok(bad.errors.customer_address);

  const ok = validateCheckoutInput({
    customer_name: 'Ahmed Raza',
    customer_phone: '03003099954',
    customer_address: 'Mazhar Farid Colony Street 2',
  });
  assert.equal(ok.valid, true);
});

test('computeReportSummary excludes cancelled orders and undelivered online orders from sales', () => {
  const mockOrders: Order[] = [
    {
      id: '1',
      order_no: 1001,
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
      amount_received: 500,
      change_given: 0,
      cancel_reason: null,
      cancelled_by: null,
      cancelled_at: null,
      created_by: 'u1',
      updated_by: null,
      business_date: '2026-12-16',
      created_at: '2026-12-16T08:00:00Z',
      updated_at: '2026-12-16T08:00:00Z',
    },
    {
      id: '2',
      order_no: 1002,
      source: 'online',
      status: 'delivered',
      payment_method: 'cash',
      payment_status: 'paid',
      customer_name: 'Bilal',
      customer_phone: '03001234567',
      customer_address: 'Sadiqabad',
      note: null,
      subtotal: 900,
      discount: 0,
      delivery_fee: 0,
      total: 900,
      amount_received: null,
      change_given: null,
      cancel_reason: null,
      cancelled_by: null,
      cancelled_at: null,
      created_by: null,
      updated_by: 'u1',
      business_date: '2026-12-16',
      created_at: '2026-12-16T09:00:00Z',
      updated_at: '2026-12-16T09:30:00Z',
    },
    {
      id: '3',
      order_no: 1003,
      source: 'online',
      status: 'new',
      payment_method: 'cash',
      payment_status: 'pending',
      customer_name: 'Usman',
      customer_phone: '03009876543',
      customer_address: 'Sadiqabad',
      note: null,
      subtotal: 450,
      discount: 0,
      delivery_fee: 0,
      total: 450,
      amount_received: null,
      change_given: null,
      cancel_reason: null,
      cancelled_by: null,
      cancelled_at: null,
      created_by: null,
      updated_by: null,
      business_date: '2026-12-16',
      created_at: '2026-12-16T10:00:00Z',
      updated_at: '2026-12-16T10:00:00Z',
    },
    {
      id: '4',
      order_no: 1004,
      source: 'counter',
      status: 'cancelled',
      payment_method: 'cash',
      payment_status: 'cancelled',
      customer_name: null,
      customer_phone: null,
      customer_address: null,
      note: null,
      subtotal: 300,
      discount: 0,
      delivery_fee: 0,
      total: 300,
      amount_received: null,
      change_given: null,
      cancel_reason: 'Mistake',
      cancelled_by: 'u1',
      cancelled_at: '2026-12-16T10:15:00Z',
      created_by: 'u1',
      updated_by: 'u1',
      business_date: '2026-12-16',
      created_at: '2026-12-16T10:10:00Z',
      updated_at: '2026-12-16T10:15:00Z',
    },
  ];
  const mockExpenses: Expense[] = [
    {
      id: 1,
      expense_date: '2026-12-16',
      title: 'Sabzi & Masala',
      category: 'Samaan',
      amount: 350,
      note: null,
      created_by: 'u1',
      created_at: '2026-12-16T07:00:00Z',
    },
  ];

  const summary = computeReportSummary(mockOrders, mockExpenses);
  assert.equal(summary.counter_sales, 500);
  assert.equal(summary.online_sales, 900);
  assert.equal(summary.total_sales, 1400);
  assert.equal(summary.online_pending_value, 450);
  assert.equal(summary.cancelled_orders, 1);
  assert.equal(summary.expenses_total, 350);
  assert.equal(summary.net_profit, 1050);

  const csv = buildReportsCsv({
    from: '2026-12-16',
    to: '2026-12-16',
    summary,
    daily: [{ day: '2026-12-16', counter_sales: 500, online_sales: 900, expenses: 350 }],
    topItems: [{ name: 'Chicken Karahi (Half)', qty: 1, revenue: 900 }],
  });
  assert.ok(csv.includes('Net Profit,1050'));
  assert.ok(csv.includes('"Chicken Karahi (Half)",1,900'));
});

test('normalizeOrderMoney preserves and recovers delivery_fee so totals never drop on updates', () => {
  // Case 1: Order #13 had subtotal 30, delivery 50, total 80, but detail payload dropped delivery_fee to 0
  const recovered = normalizeOrderMoney({
    subtotal: 30,
    discount: 0,
    delivery_fee: 0,
    total: 80,
  });
  assert.equal(recovered.delivery_fee, 50);
  assert.equal(recovered.total, 80);

  // Case 2: Status update returned stale total 30 even though delivery_fee is 50
  const protectedTotal = normalizeOrderMoney({
    subtotal: 30,
    discount: 0,
    delivery_fee: 50,
    total: 30,
  });
  assert.equal(protectedTotal.delivery_fee, 50);
  assert.equal(protectedTotal.total, 80);

  // Case 3: String numbers from Postgres numeric columns
  const coerced = normalizeOrderMoney({
    subtotal: '400' as unknown as number,
    discount: '50' as unknown as number,
    delivery_fee: '50' as unknown as number,
    total: '400' as unknown as number,
  });
  assert.equal(coerced.subtotal, 400);
  assert.equal(coerced.discount, 50);
  assert.equal(coerced.delivery_fee, 50);
  assert.equal(coerced.total, 400);
});

test('isValidPkMobile rejects dummy and repeated-digit numbers while accepting real PK numbers', () => {
  assert.equal(isValidPkMobile('03000000000'), false);
  assert.equal(isValidPkMobile('03001234567'), false);
  assert.equal(isValidPkMobile('03123456789'), false);
  assert.equal(isValidPkMobile('03111111111'), false);
  assert.equal(isValidPkMobile('123456'), false);
  assert.equal(isValidPkMobile('03003099954'), true);
  assert.equal(isValidPkMobile('+92 300 3099954'), true);
  assert.equal(isValidPkMobile('03457891234'), true);
});

test('computePaymentBreakdown and computeHourlyBreakdown aggregate completed/delivered sales accurately', () => {
  const sampleOrders = [
    {
      id: 'a',
      order_no: 1,
      source: 'counter',
      status: 'completed',
      payment_method: 'cash',
      total: 300,
      created_at: '2026-12-16T05:15:00Z', // 10:15 PKT
    },
    {
      id: 'b',
      order_no: 2,
      source: 'online',
      status: 'delivered',
      payment_method: 'cash',
      total: 550,
      created_at: '2026-12-16T05:45:00Z', // 10:45 PKT
    },
    {
      id: 'c',
      order_no: 3,
      source: 'online',
      status: 'new',
      payment_method: 'cash',
      total: 900,
      created_at: '2026-12-16T06:00:00Z', // pending online -> excluded
    },
    {
      id: 'd',
      order_no: 4,
      source: 'counter',
      status: 'cancelled',
      payment_method: 'cash',
      total: 200,
      created_at: '2026-12-16T06:00:00Z', // cancelled -> excluded
    },
  ] as Order[];

  const byPay = computePaymentBreakdown(sampleOrders);
  assert.equal(byPay.length, 1);
  assert.equal(byPay[0].method, 'cash');
  assert.equal(byPay[0].count, 2);
  assert.equal(byPay[0].total, 850);

  const byHour = computeHourlyBreakdown(sampleOrders);
  assert.equal(byHour.length, 1);
  assert.equal(byHour[0].hour, '10:00');
  assert.equal(byHour[0].orders, 2);
  assert.equal(byHour[0].sales, 850);
});
