import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LOYALTY_CONFIG,
  buildAccountsFromOrders,
  calculateMaxRedeemablePoints,
  calculatePointsEarned,
  calculateRedemptionDiscountRs,
  clampRedeemPoints,
  computeLoyaltySummaryStats,
  getLoyaltyTier,
  normalizeLoyaltyConfig,
} from './loyalty';
import type { Order } from '../types/db';

test('calculatePointsEarned floors earned points based on spend ratio and respects disabled flag', () => {
  assert.equal(calculatePointsEarned(950, DEFAULT_LOYALTY_CONFIG), 9);
  assert.equal(calculatePointsEarned(99, DEFAULT_LOYALTY_CONFIG), 0);
  assert.equal(calculatePointsEarned(1000, { ...DEFAULT_LOYALTY_CONFIG, loyalty_enabled: false }), 0);
  assert.equal(calculatePointsEarned(-200, DEFAULT_LOYALTY_CONFIG), 0);
});

test('calculateMaxRedeemablePoints respects min threshold, balance, and max discount percentage cap', () => {
  // Below minimum 20 pts -> 0
  assert.equal(
    calculateMaxRedeemablePoints({ balance: 15, subtotal: 1000, config: DEFAULT_LOYALTY_CONFIG }),
    0
  );

  // Subtotal Rs 600, max 50% = Rs 300 -> at Rs 5/pt max 60 pts, even if balance is 200
  assert.equal(
    calculateMaxRedeemablePoints({ balance: 200, subtotal: 600, config: DEFAULT_LOYALTY_CONFIG }),
    60
  );

  // Subtotal Rs 150, max 50% = Rs 75 -> 15 pts (< min 20 pts) -> 0
  assert.equal(
    calculateMaxRedeemablePoints({ balance: 100, subtotal: 150, config: DEFAULT_LOYALTY_CONFIG }),
    0
  );

  // Balance 30 pts, subtotal 2000 -> capped by balance (30 pts = Rs 150)
  assert.equal(
    calculateMaxRedeemablePoints({ balance: 30, subtotal: 2000, config: DEFAULT_LOYALTY_CONFIG }),
    30
  );
  assert.equal(calculateRedemptionDiscountRs(30, DEFAULT_LOYALTY_CONFIG), 150);
});

test('clampRedeemPoints enforces min threshold and max allowed cleanly', () => {
  assert.equal(clampRedeemPoints(10, 50, DEFAULT_LOYALTY_CONFIG), 0);
  assert.equal(clampRedeemPoints(20, 50, DEFAULT_LOYALTY_CONFIG), 20);
  assert.equal(clampRedeemPoints(80, 50, DEFAULT_LOYALTY_CONFIG), 50);
  assert.equal(clampRedeemPoints(25, 0, DEFAULT_LOYALTY_CONFIG), 0);
});

test('getLoyaltyTier computes Member, Silver, Gold, and VIP progress accurately', () => {
  assert.equal(getLoyaltyTier(0).name, 'Member');
  assert.equal(getLoyaltyTier(20).progressPct, 50);
  assert.equal(getLoyaltyTier(40).name, 'Silver');
  assert.equal(getLoyaltyTier(100).name, 'Gold');
  assert.equal(getLoyaltyTier(250).name, 'VIP');
  assert.equal(getLoyaltyTier(400).progressPct, 100);
});

test('buildAccountsFromOrders excludes cancelled and undelivered online orders and normalizes phones', () => {
  const sample = [
    {
      id: 'o1',
      order_no: 1,
      source: 'online',
      status: 'delivered',
      customer_name: 'Ali',
      customer_phone: '+92 300 3099954',
      subtotal: 900,
      discount: 0,
      delivery_fee: 50,
      total: 950,
      created_at: '2026-12-10T10:00:00Z',
      updated_at: '2026-12-10T11:00:00Z',
    },
    {
      id: 'o2',
      order_no: 2,
      source: 'online',
      status: 'new', // pending -> excluded
      customer_name: 'Ali',
      customer_phone: '03003099954',
      subtotal: 1200,
      discount: 0,
      delivery_fee: 0,
      total: 1200,
      created_at: '2026-12-11T10:00:00Z',
      updated_at: '2026-12-11T10:00:00Z',
    },
    {
      id: 'o3',
      order_no: 3,
      source: 'counter',
      status: 'cancelled', // cancelled -> excluded
      customer_name: 'Ali',
      customer_phone: '03003099954',
      subtotal: 500,
      discount: 0,
      delivery_fee: 0,
      total: 500,
      created_at: '2026-12-12T10:00:00Z',
      updated_at: '2026-12-12T10:00:00Z',
    },
    {
      id: 'o4',
      order_no: 4,
      source: 'counter',
      status: 'completed',
      customer_name: 'Ali Khan',
      customer_phone: '03003099954',
      subtotal: 1500,
      discount: 100,
      delivery_fee: 0,
      total: 1400,
      created_at: '2026-12-13T10:00:00Z',
      updated_at: '2026-12-13T10:00:00Z',
    },
  ] as Order[];

  const { accounts, transactions } = buildAccountsFromOrders(sample, DEFAULT_LOYALTY_CONFIG);
  assert.equal(accounts.length, 1);
  assert.equal(accounts[0].phone, '03003099954');
  assert.equal(accounts[0].customer_name, 'Ali Khan');
  assert.equal(accounts[0].orders_count, 2);
  // o1 eligible 900 -> 9 pts; o4 eligible 1400 -> 14 pts; total 23 pts
  assert.equal(accounts[0].points_balance, 23);
  assert.equal(accounts[0].lifetime_earned, 23);
  assert.equal(transactions.length, 2);

  const stats = computeLoyaltySummaryStats(accounts, normalizeLoyaltyConfig(DEFAULT_LOYALTY_CONFIG));
  assert.equal(stats.totalMembers, 1);
  assert.equal(stats.activePointsPool, 23);
  assert.equal(stats.liabilityRs, 115);
});
