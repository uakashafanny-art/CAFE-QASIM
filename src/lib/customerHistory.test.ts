import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  groupOrdersByCustomer,
  normalizeCustomerPhoneKey,
  summarizeCustomerHistory,
} from './customerHistory';
import type { LoyaltyAccount } from './loyalty';
import type { Order } from '../types/db';

function makeOrder(overrides: Partial<Order>): Order {
  return {
    id: overrides.id ?? 'ord-1',
    order_no: overrides.order_no ?? 1,
    source: overrides.source ?? 'online',
    status: overrides.status ?? 'delivered',
    payment_method: 'cash',
    payment_status: 'paid',
    customer_name: overrides.customer_name === undefined ? 'Ahmed' : overrides.customer_name,
    customer_phone: overrides.customer_phone === undefined ? '03003099954' : overrides.customer_phone,
    customer_address: overrides.customer_address === undefined ? 'Sadiqabad' : overrides.customer_address,
    note: overrides.note ?? null,
    is_test: overrides.is_test,
    subtotal: overrides.subtotal ?? 500,
    discount: overrides.discount ?? 0,
    delivery_fee: overrides.delivery_fee ?? 0,
    total: overrides.total ?? 500,
    amount_received: null,
    change_given: null,
    cancel_reason: null,
    cancelled_by: null,
    cancelled_at: null,
    created_by: null,
    updated_by: null,
    business_date: '2026-12-19',
    created_at: overrides.created_at ?? '2026-12-19T10:00:00.000Z',
    updated_at: overrides.updated_at ?? '2026-12-19T10:00:00.000Z',
    items: overrides.items ?? [],
  };
}

const sampleLoyalty: LoyaltyAccount[] = [
  {
    phone: '+923003099954',
    customer_name: 'Ahmed Raza',
    points_balance: 45,
    lifetime_earned: 65,
    lifetime_redeemed: 20,
    orders_count: 2,
    total_spent: 1500,
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-19T10:00:00.000Z',
  },
];

describe('customerHistory', () => {
  it('normalizes Pakistani phone formats into one canonical key', () => {
    assert.equal(normalizeCustomerPhoneKey('0300 3099954'), '03003099954');
    assert.equal(normalizeCustomerPhoneKey('+92-300-3099954'), '03003099954');
    assert.equal(normalizeCustomerPhoneKey('923003099954'), '03003099954');
    assert.equal(normalizeCustomerPhoneKey('00923003099954'), '03003099954');
    assert.equal(normalizeCustomerPhoneKey('3003099954'), '03003099954');
    assert.equal(normalizeCustomerPhoneKey(''), '');
  });

  it('groups orders by normalized phone, attaches loyalty points, and skips anonymous orders', () => {
    const orders: Order[] = [
      makeOrder({
        id: 'o1',
        order_no: 1,
        customer_name: 'Ahmed',
        customer_phone: '0300 3099954',
        total: 600,
        created_at: '2026-12-18T10:00:00.000Z',
      }),
      makeOrder({
        id: 'o2',
        order_no: 2,
        customer_name: 'Ahmed Raza',
        customer_phone: '+923003099954',
        total: 900,
        created_at: '2026-12-19T12:00:00.000Z',
      }),
      makeOrder({
        id: 'o3',
        order_no: 3,
        customer_name: 'Walk-in',
        customer_phone: null,
        total: 200,
      }),
      makeOrder({
        id: 'o4',
        order_no: 4,
        customer_name: 'Bilal',
        customer_phone: '03125556666',
        total: 400,
        created_at: '2026-12-19T08:00:00.000Z',
      }),
    ];

    const grouped = groupOrdersByCustomer(orders, sampleLoyalty);
    assert.equal(grouped.length, 2);
    assert.equal(grouped[0].phone, '03003099954');
    assert.equal(grouped[0].name, 'Ahmed Raza');
    assert.equal(grouped[0].ordersCount, 2);
    assert.equal(grouped[0].totalSpent, 1500);
    assert.equal(grouped[0].loyaltyPoints, 45);
    assert.equal(grouped[0].orders[0].order_no, 2);
    assert.equal(grouped[1].phone, '03125556666');
    assert.equal(grouped[1].loyaltyPoints, null);

    const summary = summarizeCustomerHistory(grouped);
    assert.deepEqual(summary, {
      totalCustomers: 2,
      repeatCustomers: 1,
      totalRealSpent: 1900,
      totalLoyaltyPoints: 45,
    });
  });

  it('excludes test orders and cancelled orders from totals even when includeTestOrders is true', () => {
    const orders: Order[] = [
      makeOrder({
        id: 'r1',
        order_no: 10,
        customer_phone: '03003099954',
        total: 500,
        status: 'delivered',
      }),
      makeOrder({
        id: 'c1',
        order_no: 11,
        customer_phone: '03003099954',
        total: 700,
        status: 'cancelled',
      }),
      makeOrder({
        id: 't1',
        order_no: 12,
        customer_phone: '03003099954',
        total: 9999,
        note: '[TEST] checking live flow',
      }),
      makeOrder({
        id: 't-only',
        order_no: 13,
        customer_name: 'Tester',
        customer_phone: '03459998888',
        total: 300,
        is_test: true,
      }),
    ];

    const defaultGrouped = groupOrdersByCustomer(orders, [], { includeTestOrders: false });
    assert.equal(defaultGrouped.length, 1);
    assert.equal(defaultGrouped[0].ordersCount, 1);
    assert.equal(defaultGrouped[0].totalSpent, 500);
    assert.equal(defaultGrouped[0].cancelledOrdersCount, 1);
    assert.equal(defaultGrouped[0].testOrdersCount, 1);
    assert.equal(defaultGrouped[0].orders.length, 2); // real + cancelled, no test

    const withTest = groupOrdersByCustomer(orders, [], { includeTestOrders: true });
    assert.equal(withTest.length, 2);
    const ahmed = withTest.find((c) => c.phone === '03003099954')!;
    assert.equal(ahmed.ordersCount, 1); // still excludes test & cancelled!
    assert.equal(ahmed.totalSpent, 500); // still excludes test & cancelled!
    assert.equal(ahmed.orders.length, 3); // real + cancelled + test visible

    const tester = withTest.find((c) => c.phone === '03459998888')!;
    assert.equal(tester.ordersCount, 0);
    assert.equal(tester.totalSpent, 0);
    assert.equal(tester.testOrdersCount, 1);
  });

  it('filters customers by name or normalized phone', () => {
    const orders: Order[] = [
      makeOrder({ id: 'a1', customer_name: 'Salman Khan', customer_phone: '03001112222' }),
      makeOrder({ id: 'b1', customer_name: 'Usman Ali', customer_phone: '03219998877' }),
    ];

    assert.equal(groupOrdersByCustomer(orders, [], { search: 'salman' }).length, 1);
    assert.equal(groupOrdersByCustomer(orders, [], { search: '+923219998877' }).length, 1);
    assert.equal(groupOrdersByCustomer(orders, [], { search: '9998877' }).length, 1);
    assert.equal(groupOrdersByCustomer(orders, [], { search: 'nobody' }).length, 0);
  });
});
