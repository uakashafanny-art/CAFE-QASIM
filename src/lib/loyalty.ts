import type { Order } from '../types/db';
import { normalizePkPhone } from './validators';

export type LoyaltyTxType = 'earn' | 'redeem' | 'adjust' | 'void_reversal';

export interface LoyaltyConfig {
  loyalty_enabled: boolean;
  loyalty_earn_per_rs: number;
  loyalty_point_value_rs: number;
  loyalty_min_redeem_points: number;
  loyalty_max_discount_pct: number;
}

export interface LoyaltyAccount {
  phone: string;
  customer_name: string | null;
  points_balance: number;
  lifetime_earned: number;
  lifetime_redeemed: number;
  orders_count: number;
  total_spent: number;
  updated_at: string;
  created_at: string;
}

export interface LoyaltyTransaction {
  id: string;
  phone: string;
  order_id: string | null;
  order_no: number | null;
  tx_type: LoyaltyTxType;
  points: number; // positive for earn/reversal/bonus, negative for redeem/deduct
  amount_rs: number;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface LoyaltyLookupResult {
  account: LoyaltyAccount | null;
  transactions: LoyaltyTransaction[];
  config: LoyaltyConfig;
  redeemable_points: number;
  max_discount_rs: number;
  balance_value_rs: number;
  tier: LoyaltyTier;
}

export interface LoyaltyTier {
  name: 'Member' | 'Silver' | 'Gold' | 'VIP';
  nextName: 'Silver' | 'Gold' | 'VIP' | null;
  nextAt: number | null;
  progressPct: number;
}

export const DEFAULT_LOYALTY_CONFIG: LoyaltyConfig = {
  loyalty_enabled: true,
  loyalty_earn_per_rs: 100, // Rs 100 spent = 1 point
  loyalty_point_value_rs: 5, // 1 point = Rs 5 discount
  loyalty_min_redeem_points: 20, // Minimum 20 points (= Rs 100 discount)
  loyalty_max_discount_pct: 50, // Max 50% of order subtotal can be covered by points
};

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function normalizeLoyaltyConfig(partial?: Partial<LoyaltyConfig> | null): LoyaltyConfig {
  return {
    loyalty_enabled:
      typeof partial?.loyalty_enabled === 'boolean'
        ? partial.loyalty_enabled
        : DEFAULT_LOYALTY_CONFIG.loyalty_enabled,
    loyalty_earn_per_rs: clampInt(partial?.loyalty_earn_per_rs, DEFAULT_LOYALTY_CONFIG.loyalty_earn_per_rs, 10, 10000),
    loyalty_point_value_rs: clampInt(
      partial?.loyalty_point_value_rs,
      DEFAULT_LOYALTY_CONFIG.loyalty_point_value_rs,
      1,
      500
    ),
    loyalty_min_redeem_points: clampInt(
      partial?.loyalty_min_redeem_points,
      DEFAULT_LOYALTY_CONFIG.loyalty_min_redeem_points,
      1,
      10000
    ),
    loyalty_max_discount_pct: clampInt(
      partial?.loyalty_max_discount_pct,
      DEFAULT_LOYALTY_CONFIG.loyalty_max_discount_pct,
      5,
      100
    ),
  };
}

export function calculatePointsEarned(eligibleAmountRs: number, config: LoyaltyConfig): number {
  if (!config.loyalty_enabled) return 0;
  const safeAmount = Math.max(0, Math.round(Number(eligibleAmountRs) || 0));
  if (safeAmount <= 0 || config.loyalty_earn_per_rs <= 0) return 0;
  return Math.floor(safeAmount / config.loyalty_earn_per_rs);
}

export function calculateRedemptionDiscountRs(pointsToRedeem: number, config: LoyaltyConfig): number {
  if (!config.loyalty_enabled) return 0;
  const pts = Math.max(0, Math.floor(Number(pointsToRedeem) || 0));
  return pts * Math.max(1, config.loyalty_point_value_rs);
}

export function calculateMaxRedeemablePoints(params: {
  balance: number;
  subtotal: number;
  config: LoyaltyConfig;
}): number {
  const { balance, subtotal, config } = params;
  if (!config.loyalty_enabled) return 0;

  const safeBalance = Math.max(0, Math.floor(Number(balance) || 0));
  const safeSubtotal = Math.max(0, Math.round(Number(subtotal) || 0));
  if (safeBalance < config.loyalty_min_redeem_points || safeSubtotal <= 0) return 0;

  const maxDiscountByPct = Math.floor((safeSubtotal * config.loyalty_max_discount_pct) / 100);
  const maxPointsByPct = Math.floor(maxDiscountByPct / Math.max(1, config.loyalty_point_value_rs));
  const maxAllowed = Math.min(safeBalance, maxPointsByPct);

  return maxAllowed >= config.loyalty_min_redeem_points ? maxAllowed : 0;
}

export function clampRedeemPoints(
  requested: number,
  maxAllowed: number,
  config: LoyaltyConfig
): number {
  if (!config.loyalty_enabled || maxAllowed < config.loyalty_min_redeem_points) return 0;
  const clean = Math.max(0, Math.floor(Number(requested) || 0));
  if (clean < config.loyalty_min_redeem_points) return 0;
  return Math.min(clean, maxAllowed);
}

export function getLoyaltyTier(lifetimeEarned: number): LoyaltyTier {
  const pts = Math.max(0, Math.floor(Number(lifetimeEarned) || 0));
  if (pts >= 250) {
    return { name: 'VIP', nextName: null, nextAt: null, progressPct: 100 };
  }
  if (pts >= 100) {
    return {
      name: 'Gold',
      nextName: 'VIP',
      nextAt: 250,
      progressPct: Math.min(100, Math.round(((pts - 100) / 150) * 100)),
    };
  }
  if (pts >= 40) {
    return {
      name: 'Silver',
      nextName: 'Gold',
      nextAt: 100,
      progressPct: Math.min(100, Math.round(((pts - 40) / 60) * 100)),
    };
  }
  return {
    name: 'Member',
    nextName: 'Silver',
    nextAt: 40,
    progressPct: Math.min(100, Math.round((pts / 40) * 100)),
  };
}

export function computeLoyaltySummaryStats(
  accounts: LoyaltyAccount[],
  config: LoyaltyConfig
): {
  totalMembers: number;
  activePointsPool: number;
  liabilityRs: number;
  totalEarned: number;
  totalRedeemed: number;
} {
  let activePointsPool = 0;
  let totalEarned = 0;
  let totalRedeemed = 0;
  for (const a of accounts) {
    activePointsPool += Math.max(0, Math.floor(a.points_balance || 0));
    totalEarned += Math.max(0, Math.floor(a.lifetime_earned || 0));
    totalRedeemed += Math.max(0, Math.floor(a.lifetime_redeemed || 0));
  }
  return {
    totalMembers: accounts.length,
    activePointsPool,
    liabilityRs: activePointsPool * Math.max(1, config.loyalty_point_value_rs),
    totalEarned,
    totalRedeemed,
  };
}

/**
 * Pure helper to derive historical loyalty balances from existing completed/delivered orders.
 * Useful when bootstrapping local storage from existing order history without double-counting.
 */
export function buildAccountsFromOrders(
  orders: Order[],
  config: LoyaltyConfig
): { accounts: LoyaltyAccount[]; transactions: LoyaltyTransaction[] } {
  const accountMap = new Map<string, LoyaltyAccount>();
  const transactions: LoyaltyTransaction[] = [];

  const sorted = [...orders].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  for (const o of sorted) {
    if (!o.customer_phone) continue;
    if (o.status === 'cancelled') continue;
    if (o.source === 'online' && o.status !== 'delivered') continue;
    if (o.source === 'counter' && o.status !== 'completed') continue;

    const phone = normalizePkPhone(o.customer_phone);
    if (!/^03\d{9}$/.test(phone)) continue;

    const eligibleRs = Math.max(0, (Number(o.subtotal) || 0) - (Number(o.discount) || 0));
    const earned = calculatePointsEarned(eligibleRs, config);
    const existing = accountMap.get(phone);
    const acc: LoyaltyAccount = existing ?? {
      phone,
      customer_name: o.customer_name || null,
      points_balance: 0,
      lifetime_earned: 0,
      lifetime_redeemed: 0,
      orders_count: 0,
      total_spent: 0,
      created_at: o.created_at,
      updated_at: o.updated_at || o.created_at,
    };

    acc.customer_name = o.customer_name || acc.customer_name;
    acc.points_balance += earned;
    acc.lifetime_earned += earned;
    acc.orders_count += 1;
    acc.total_spent += Number(o.total) || 0;
    acc.updated_at = o.updated_at || o.created_at;
    accountMap.set(phone, acc);

    if (earned > 0) {
      transactions.push({
        id: `seed-earn-${o.id}`,
        phone,
        order_id: o.id,
        order_no: o.order_no,
        tx_type: 'earn',
        points: earned,
        amount_rs: eligibleRs,
        note: `Order #${o.order_no} completed`,
        created_by: null,
        created_at: o.updated_at || o.created_at,
      });
    }
  }

  return {
    accounts: Array.from(accountMap.values()).sort((a, b) => b.points_balance - a.points_balance),
    transactions: transactions.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    ),
  };
}
