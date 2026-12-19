import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_MIN_ORDER_RS,
  evaluateOrderCart,
  formatDeliveryFeeLabel,
  getOrderRules,
} from './orderRules';

test('getOrderRules applies single default minimum order when settings.min_order is 0', () => {
  const rules = getOrderRules({ min_order: 0, delivery_fee: 0 });
  assert.equal(rules.minOrder, DEFAULT_MIN_ORDER_RS);
  assert.equal(rules.deliveryFee, 0);
  assert.equal(rules.deliveryFeeLabel, 'Free / Confirm on Call');
});

test('getOrderRules uses configured positive min_order and delivery_fee everywhere', () => {
  const rules = getOrderRules({ min_order: 350, delivery_fee: 60 });
  assert.equal(rules.minOrder, 350);
  assert.equal(rules.deliveryFee, 60);
  assert.equal(rules.deliveryFeeLabel, 'Rs 60');
});

test('formatDeliveryFeeLabel matches for all fee inputs', () => {
  assert.equal(formatDeliveryFeeLabel(0), 'Free / Confirm on Call');
  assert.equal(formatDeliveryFeeLabel(-10), 'Free / Confirm on Call');
  assert.equal(formatDeliveryFeeLabel(50), 'Rs 50');
});

test('evaluateOrderCart computes belowMinOrder, remainingForMin, and progress consistently for delivery', () => {
  const res = evaluateOrderCart({
    subtotal: 150,
    hasItems: true,
    settings: { min_order: 0, delivery_fee: 50 },
    orderType: 'delivery',
  });
  assert.equal(res.minOrder, 200);
  assert.equal(res.belowMinOrder, true);
  assert.equal(res.remainingForMin, 50);
  assert.equal(res.progressPct, 75);
  assert.equal(res.appliedDeliveryFee, 50);
  assert.equal(res.appliedDeliveryFeeLabel, 'Rs 50');
  assert.equal(res.total, 200);
});

test('evaluateOrderCart waives delivery fee for takeaway and table orders', () => {
  const takeaway = evaluateOrderCart({
    subtotal: 500,
    hasItems: true,
    settings: { min_order: 200, delivery_fee: 80 },
    orderType: 'takeaway',
    discount: 50,
  });
  assert.equal(takeaway.appliedDeliveryFee, 0);
  assert.equal(takeaway.appliedDeliveryFeeLabel, 'Rs 0 (No Delivery)');
  assert.equal(takeaway.total, 450);

  const table = evaluateOrderCart({
    subtotal: 500,
    hasItems: true,
    settings: { min_order: 200, delivery_fee: 80 },
    orderType: 'table',
  });
  assert.equal(table.appliedDeliveryFee, 0);
  assert.equal(table.appliedDeliveryFeeLabel, 'Rs 0 (No Delivery)');
  assert.equal(table.total, 500);
});
