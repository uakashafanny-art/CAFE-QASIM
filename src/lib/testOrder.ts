import type { Order } from '../types/db';

export const TEST_ORDER_TAG = '[TEST]';

const TEST_TAG_RE = /\[TEST\]|\bTEST\s+ORDER\b/i;

/**
 * Returns true if an order is marked as a test/practice order.
 * Works both with the optional DB column (`is_test`) and without any migration
 * via the `[TEST]` tag in `note` or `customer_name`.
 */
export function isTestOrder(
  order?: Pick<Order, 'is_test' | 'note' | 'customer_name'> | null
): boolean {
  if (!order) return false;
  if (order.is_test === true) return true;
  if (order.note && TEST_TAG_RE.test(order.note)) return true;
  if (order.customer_name && TEST_TAG_RE.test(order.customer_name)) return true;
  return false;
}

export function excludeTestOrders<T extends Pick<Order, 'is_test' | 'note' | 'customer_name'>>(
  orders: T[]
): T[] {
  return orders.filter((o) => !isTestOrder(o));
}

export function onlyTestOrders<T extends Pick<Order, 'is_test' | 'note' | 'customer_name'>>(
  orders: T[]
): T[] {
  return orders.filter((o) => isTestOrder(o));
}

export function applyTestTagToNote(note: string | null | undefined, markAsTest: boolean): string | null {
  const cleaned = (note ?? '').replace(/\[TEST\]\s*/gi, '').trim();
  if (markAsTest) {
    return cleaned ? `${TEST_ORDER_TAG} ${cleaned}` : TEST_ORDER_TAG;
  }
  return cleaned || null;
}
