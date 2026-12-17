import type {
  DashboardTodayData,
  ReportDailyRow,
  ReportSummary,
  ReportTopItemRow,
} from '../types/db';

export function unwrapSingleRpc<T>(data: unknown): T | null {
  if (data === null || data === undefined) return null;
  if (Array.isArray(data)) {
    return (data[0] as T | undefined) ?? null;
  }
  return data as T;
}

function toNum(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function normalizeReportTopItems(raw: unknown): ReportTopItemRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      name: String(item.name ?? item.name_snapshot ?? 'Item'),
      qty: toNum(item.qty ?? item.quantity),
      revenue: toNum(item.revenue ?? item.line_total),
    }));
}

export function normalizeDashboardToday(raw: unknown): DashboardTodayData {
  const row = unwrapSingleRpc<Record<string, unknown>>(raw) ?? {};
  return {
    counter_sales: toNum(row.counter_sales),
    online_sales: toNum(row.online_sales),
    total_sales: toNum(row.total_sales),
    orders_count: toNum(row.orders_count),
    new_online_orders: toNum(row.new_online_orders),
    expenses_total: toNum(row.expenses_total),
    net_profit: toNum(row.net_profit),
    top_items: normalizeReportTopItems(row.top_items),
  };
}

export function normalizeReportSummary(raw: unknown): ReportSummary {
  const row = unwrapSingleRpc<Record<string, unknown>>(raw) ?? {};
  return {
    counter_sales: toNum(row.counter_sales),
    online_sales: toNum(row.online_sales),
    total_sales: toNum(row.total_sales),
    counter_orders: toNum(row.counter_orders),
    online_orders: toNum(row.online_orders),
    cancelled_orders: toNum(row.cancelled_orders),
    online_pending_value: toNum(row.online_pending_value),
    expenses_total: toNum(row.expenses_total),
    net_profit: toNum(row.net_profit),
  };
}

export function normalizeReportDaily(raw: unknown): ReportDailyRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
    .map((r) => ({
      day: String(r.day ?? ''),
      counter_sales: toNum(r.counter_sales),
      online_sales: toNum(r.online_sales),
      expenses: toNum(r.expenses),
    }));
}

export function normalizeExpectedCash(raw: unknown): number {
  if (typeof raw === 'number' || typeof raw === 'string') {
    return toNum(raw);
  }
  const row = unwrapSingleRpc<Record<string, unknown>>(raw);
  if (!row) return 0;
  return toNum(row.expected_cash ?? row.closing_expected ?? Object.values(row)[0]);
}
