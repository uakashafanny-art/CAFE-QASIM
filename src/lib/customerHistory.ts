import type { Order } from '../types/db';
import type { LoyaltyAccount } from './loyalty';
import { isTestOrder } from './testOrder';
import { normalizePkPhone } from './validators';

export interface CustomerHistoryRecord {
  phone: string;
  name: string;
  ordersCount: number;
  totalSpent: number;
  cancelledOrdersCount: number;
  testOrdersCount: number;
  lastOrderAt: string;
  lastOrderNo: number | null;
  loyaltyPoints: number | null;
  loyaltyLifetimeEarned: number | null;
  orders: Order[];
}

export interface GroupCustomersOptions {
  includeTestOrders?: boolean;
  search?: string;
}

export interface CustomerHistorySummary {
  totalCustomers: number;
  repeatCustomers: number;
  totalRealSpent: number;
  totalLoyaltyPoints: number;
}

/**
 * Normalizes Pakistani phone formats (03xx, +923xx, 923xx, 00923xx, 3xxxxxxxxx)
 * into a single canonical grouping key (03xxxxxxxxx when possible).
 */
export function normalizeCustomerPhoneKey(raw?: string | null): string {
  if (!raw) return '';
  let cleaned = raw.replace(/[\s\-()]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('0092')) {
    cleaned = '0' + cleaned.slice(4);
  } else if (cleaned.length === 10 && cleaned.startsWith('3')) {
    cleaned = '0' + cleaned;
  } else {
    cleaned = normalizePkPhone(cleaned);
  }
  const digits = cleaned.replace(/[^0-9]/g, '');
  if (digits.length < 7) return '';
  if (digits.startsWith('92') && digits.length === 12) {
    return '0' + digits.slice(2);
  }
  return digits;
}

/**
 * Groups orders by normalized customer phone number for Admin Customer History.
 * - Excludes test orders from real totals (`ordersCount`, `totalSpent`) ALWAYS,
 *   even when `includeTestOrders` is enabled (so test orders can be inspected
 *   without polluting real customer revenue totals).
 * - Excludes cancelled orders from `ordersCount` and `totalSpent`.
 */
export function groupOrdersByCustomer(
  orders: Order[],
  loyaltyAccounts: LoyaltyAccount[] = [],
  options: GroupCustomersOptions = {}
): CustomerHistoryRecord[] {
  const includeTestOrders = Boolean(options.includeTestOrders);
  const searchRaw = options.search?.trim().toLowerCase() ?? '';
  const searchDigits = searchRaw.replace(/[^0-9]/g, '');

  const loyaltyByPhone = new Map<string, LoyaltyAccount>();
  for (const acc of loyaltyAccounts) {
    const key = normalizeCustomerPhoneKey(acc.phone);
    if (!key) continue;
    loyaltyByPhone.set(key, acc);
  }

  interface Bucket {
    phone: string;
    nameCandidates: Array<{ name: string; at: number }>;
    allOrders: Order[];
    realOrders: Order[];
    testOrders: Order[];
  }

  const buckets = new Map<string, Bucket>();

  for (const order of orders) {
    const phoneKey = normalizeCustomerPhoneKey(order.customer_phone);
    if (!phoneKey) continue;

    let bucket = buckets.get(phoneKey);
    if (!bucket) {
      bucket = {
        phone: phoneKey,
        nameCandidates: [],
        allOrders: [],
        realOrders: [],
        testOrders: [],
      };
      buckets.set(phoneKey, bucket);
    }

    bucket.allOrders.push(order);
    const createdMs = new Date(order.created_at).getTime() || 0;
    const isTest = isTestOrder(order);
    if (isTest) {
      bucket.testOrders.push(order);
    } else {
      bucket.realOrders.push(order);
      if (order.customer_name && order.customer_name.trim()) {
        bucket.nameCandidates.push({ name: order.customer_name.trim(), at: createdMs });
      }
    }
  }

  const records: CustomerHistoryRecord[] = [];

  for (const bucket of buckets.values()) {
    const visibleOrders = (includeTestOrders ? bucket.allOrders : bucket.realOrders)
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Hide test-only customers when test orders toggle is off
    if (visibleOrders.length === 0) continue;

    const validRealOrders = bucket.realOrders.filter((o) => o.status !== 'cancelled');
    const cancelledOrdersCount = bucket.realOrders.filter((o) => o.status === 'cancelled').length;

    const ordersCount = validRealOrders.length;
    const totalSpent = validRealOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    const loyalty = loyaltyByPhone.get(bucket.phone) ?? null;

    // Pick newest non-empty name from real orders, fallback to any order name, loyalty name, or 'Customer'
    let displayName = '';
    if (bucket.nameCandidates.length > 0) {
      bucket.nameCandidates.sort((a, b) => b.at - a.at);
      displayName = bucket.nameCandidates[0].name;
    } else {
      const anyNamed = visibleOrders.find((o) => o.customer_name && o.customer_name.trim());
      if (anyNamed?.customer_name) {
        displayName = anyNamed.customer_name.trim();
      } else if (loyalty?.customer_name?.trim()) {
        displayName = loyalty.customer_name.trim();
      } else {
        displayName = 'Customer';
      }
    }

    const latestOrder = visibleOrders[0];
    const latestRealOrder = bucket.realOrders
      .slice()
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0];

    records.push({
      phone: bucket.phone,
      name: displayName,
      ordersCount,
      totalSpent: Math.round(totalSpent),
      cancelledOrdersCount,
      testOrdersCount: bucket.testOrders.length,
      lastOrderAt: (latestRealOrder ?? latestOrder).created_at,
      lastOrderNo: (latestRealOrder ?? latestOrder).order_no,
      loyaltyPoints: loyalty ? loyalty.points_balance : null,
      loyaltyLifetimeEarned: loyalty ? loyalty.lifetime_earned : null,
      orders: visibleOrders,
    });
  }

  records.sort((a, b) => new Date(b.lastOrderAt).getTime() - new Date(a.lastOrderAt).getTime());

  if (!searchRaw) return records;

  const normalizedQueryPhone = normalizeCustomerPhoneKey(searchRaw);
  return records.filter((rec) => {
    if (rec.name.toLowerCase().includes(searchRaw)) return true;
    if (rec.phone.includes(searchRaw)) return true;
    if (searchDigits && rec.phone.includes(searchDigits)) return true;
    if (normalizedQueryPhone && rec.phone.includes(normalizedQueryPhone)) return true;
    return false;
  });
}

export function summarizeCustomerHistory(records: CustomerHistoryRecord[]): CustomerHistorySummary {
  let repeatCustomers = 0;
  let totalRealSpent = 0;
  let totalLoyaltyPoints = 0;

  for (const r of records) {
    if (r.ordersCount >= 2) repeatCustomers += 1;
    totalRealSpent += r.totalSpent;
    if (r.loyaltyPoints !== null && r.loyaltyPoints > 0) {
      totalLoyaltyPoints += r.loyaltyPoints;
    }
  }

  return {
    totalCustomers: records.length,
    repeatCustomers,
    totalRealSpent: Math.round(totalRealSpent),
    totalLoyaltyPoints,
  };
}
