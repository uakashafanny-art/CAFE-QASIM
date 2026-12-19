import { toPktBusinessDate } from './format';
import { isTestOrder } from './testOrder';
import type { Order, OrderStatus, ReportDailyRow, ReportSummary, ReportTopItemRow, Expense } from '../types/db';

export interface PosLineInput {
  rate: number;
  qty: number;
}

export interface PosTotalsResult {
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  changeGiven: number | null;
}

export function calculatePosTotals(params: {
  items: PosLineInput[];
  discountType: 'amount' | 'percent' | null;
  discountValue: number;
  deliveryFee: number;
  amountReceived: number | null;
}): PosTotalsResult {
  const subtotal = params.items.reduce(
    (sum, item) => sum + Math.max(0, Math.round(item.rate)) * Math.max(0, Math.round(item.qty)),
    0
  );

  const rawDiscountVal = Math.max(0, Number(params.discountValue) || 0);
  let discount = 0;
  if (params.discountType === 'percent') {
    const pct = Math.min(100, rawDiscountVal);
    discount = Math.round((subtotal * pct) / 100);
  } else if (params.discountType === 'amount') {
    discount = Math.min(subtotal, Math.round(rawDiscountVal));
  }

  const deliveryFee = Math.max(0, Math.round(Number(params.deliveryFee) || 0));
  const total = Math.max(0, subtotal - discount + deliveryFee);

  let changeGiven: number | null = null;
  if (params.amountReceived !== null && Number.isFinite(params.amountReceived)) {
    changeGiven = Math.round(params.amountReceived) - total;
  }

  return {
    subtotal,
    discount,
    deliveryFee,
    total,
    changeGiven,
  };
}

const ONLINE_TRANSITIONS: Record<OrderStatus, OrderStatus | null> = {
  new: 'preparing',
  preparing: 'ready',
  ready: 'out_for_delivery',
  out_for_delivery: 'delivered',
  delivered: null,
  completed: null,
  cancelled: null,
};

export function getNextOnlineStatus(current: OrderStatus): OrderStatus | null {
  return ONLINE_TRANSITIONS[current] ?? null;
}

export function isValidOnlineStatusTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ONLINE_TRANSITIONS[from] === to;
}

export function computeReportSummary(orders: Order[], expenses: Expense[]): ReportSummary {
  let counter_sales = 0;
  let online_sales = 0;
  let counter_orders = 0;
  let online_orders = 0;
  let cancelled_orders = 0;
  let online_pending_value = 0;

  for (const o of orders) {
    if (isTestOrder(o)) continue;
    if (o.status === 'cancelled') {
      cancelled_orders += 1;
      continue;
    }
    if (o.source === 'counter' && o.status === 'completed') {
      counter_sales += o.total;
      counter_orders += 1;
    } else if (o.source === 'online') {
      online_orders += 1;
      if (o.status === 'delivered') {
        online_sales += o.total;
      } else {
        online_pending_value += o.total;
      }
    }
  }

  const total_sales = counter_sales + online_sales;
  const expenses_total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const net_profit = total_sales - expenses_total;

  return {
    counter_sales,
    online_sales,
    total_sales,
    counter_orders,
    online_orders,
    cancelled_orders,
    online_pending_value,
    expenses_total,
    net_profit,
  };
}

export function computeReportDaily(orders: Order[], expenses: Expense[]): ReportDailyRow[] {
  const map = new Map<string, ReportDailyRow>();

  const ensureDay = (day: string): ReportDailyRow => {
    let row = map.get(day);
    if (!row) {
      row = { day, counter_sales: 0, online_sales: 0, expenses: 0 };
      map.set(day, row);
    }
    return row;
  };

  for (const o of orders) {
    if (isTestOrder(o)) continue;
    if (o.status === 'cancelled') continue;
    const dayKey = o.created_at ? toPktBusinessDate(o.created_at) : o.business_date;
    const row = ensureDay(dayKey);
    if (o.source === 'counter' && o.status === 'completed') {
      row.counter_sales += o.total;
    } else if (o.source === 'online' && o.status === 'delivered') {
      row.online_sales += o.total;
    }
  }

  for (const e of expenses) {
    const row = ensureDay(e.expense_date);
    row.expenses += e.amount;
  }

  return Array.from(map.values()).sort((a, b) => a.day.localeCompare(b.day));
}

export function computeTopItems(orders: Order[], limit = 10): ReportTopItemRow[] {
  const map = new Map<string, ReportTopItemRow>();

  for (const o of orders) {
    if (isTestOrder(o)) continue;
    if (o.status === 'cancelled') continue;
    if (o.source === 'online' && o.status !== 'delivered') continue;
    for (const item of o.items ?? []) {
      const existing = map.get(item.name_snapshot);
      if (existing) {
        existing.qty += item.quantity;
        existing.revenue += item.line_total;
      } else {
        map.set(item.name_snapshot, {
          name: item.name_snapshot,
          qty: item.quantity,
          revenue: item.line_total,
        });
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.qty - a.qty || b.revenue - a.revenue)
    .slice(0, limit);
}

export function buildReportsCsv(params: {
  from: string;
  to: string;
  summary: ReportSummary;
  daily: ReportDailyRow[];
  topItems: ReportTopItemRow[];
}): string {
  const lines: string[] = [];
  lines.push(`Cafe Qasim Sales Report,${params.from} to ${params.to}`);
  lines.push('');
  lines.push('Metric,Amount (Rs)');
  lines.push(`Counter Sales,${params.summary.counter_sales}`);
  lines.push(`Online Sales (Delivered),${params.summary.online_sales}`);
  lines.push(`Total Sales,${params.summary.total_sales}`);
  lines.push(`Expenses,${params.summary.expenses_total}`);
  lines.push(`Net Profit,${params.summary.net_profit}`);
  lines.push(`Counter Orders,${params.summary.counter_orders}`);
  lines.push(`Online Orders,${params.summary.online_orders}`);
  lines.push(`Cancelled Orders,${params.summary.cancelled_orders}`);
  lines.push('');
  lines.push('Date,Counter Sales,Online Sales,Total Sales,Expenses,Net');
  for (const d of params.daily) {
    const total = d.counter_sales + d.online_sales;
    lines.push(`${d.day},${d.counter_sales},${d.online_sales},${total},${d.expenses},${total - d.expenses}`);
  }
  lines.push('');
  lines.push('Top Item,Quantity Sold,Revenue (Rs)');
  for (const t of params.topItems) {
    const safeName = `"${t.name.replace(/"/g, '""')}"`;
    lines.push(`${safeName},${t.qty},${t.revenue}`);
  }
  return lines.join('\n');
}

/**
 * Normalizes numeric order money fields so delivery_fee and total
 * are NEVER dropped or coerced to NaN across list, detail, receipt, or status updates.
 */
export function normalizeOrderMoney<T extends Partial<Order>>(row: T): T & {
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  amount_received: number | null;
  change_given: number | null;
} {
  const num = (v: unknown): number => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  };

  const items = Array.isArray(row.items) ? row.items : [];
  const itemsSum = items.reduce((s, it) => s + num(it.line_total ?? num(it.rate_snapshot) * num(it.quantity)), 0);
  const rawSubtotal = num(row.subtotal);
  const subtotal = rawSubtotal > 0 ? rawSubtotal : itemsSum;
  const discount = num(row.discount);
  const rawDelivery = num(row.delivery_fee);
  const rawTotal = num(row.total);

  // If rawDelivery is missing/0 but stored total exceeds (subtotal - discount), recover delivery_fee
  const inferredDelivery =
    rawDelivery > 0
      ? rawDelivery
      : rawTotal > Math.max(0, subtotal - discount)
        ? rawTotal - Math.max(0, subtotal - discount)
        : 0;

  // Never let a stale update drop delivery_fee from total
  const expectedTotal = Math.max(0, subtotal - discount + inferredDelivery);
  const total = Math.max(rawTotal, expectedTotal);

  return {
    ...row,
    subtotal,
    discount,
    delivery_fee: inferredDelivery,
    total,
    amount_received:
      row.amount_received === null || row.amount_received === undefined
        ? null
        : num(row.amount_received),
    change_given:
      row.change_given === null || row.change_given === undefined
        ? null
        : Math.round(Number(row.change_given) || 0),
  };
}

export function computePaymentBreakdown(orders: Order[]): Array<{ method: string; count: number; total: number }> {
  const map = new Map<string, { method: string; count: number; total: number }>();
  for (const o of orders) {
    if (isTestOrder(o)) continue;
    if (o.status === 'cancelled') continue;
    if (o.source === 'online' && o.status !== 'delivered') continue;
    const method = (o.payment_method || 'cash').toLowerCase();
    const cur = map.get(method) ?? { method, count: 0, total: 0 };
    cur.count += 1;
    cur.total += Number(o.total) || 0;
    map.set(method, cur);
  }
  return Array.from(map.values()).sort((a, b) => b.total - a.total);
}

export function computeHourlyBreakdown(orders: Order[]): Array<{ hour: string; sales: number; orders: number }> {
  const map = new Map<number, { hour: string; sales: number; orders: number }>();
  for (const o of orders) {
    if (isTestOrder(o)) continue;
    if (o.status === 'cancelled') continue;
    if (o.source === 'online' && o.status !== 'delivered') continue;
    const d = new Date(o.created_at);
    if (Number.isNaN(d.getTime())) continue;
    const pktHour = Number(
      new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Karachi' }).format(d)
    );
    const key = Number.isFinite(pktHour) ? pktHour % 24 : 0;
    const label = `${String(key).padStart(2, '0')}:00`;
    const cur = map.get(key) ?? { hour: label, sales: 0, orders: 0 };
    cur.sales += Number(o.total) || 0;
    cur.orders += 1;
    map.set(key, cur);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, v]) => v);
}

