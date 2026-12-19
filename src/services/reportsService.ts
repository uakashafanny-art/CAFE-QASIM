import { getReadySupabase } from '../lib/supabaseClient';
import { getPktDayRangeIso, getPktToday, toPktBusinessDate } from '../lib/format';
import {
  computeHourlyBreakdown,
  computePaymentBreakdown,
  computeReportDaily,
  computeReportSummary,
  computeTopItems,
  normalizeOrderMoney,
} from '../lib/calculations';
import {
  normalizeDashboardToday,
  normalizeReportDaily,
  normalizeReportSummary,
  normalizeReportTopItems,
} from '../lib/rpcNormalize';
import type {
  DashboardTodayData,
  Expense,
  Order,
  OrderItem,
  ReportDailyRow,
  ReportSummary,
  ReportTopItemRow,
} from '../types/db';
import { loadMockDb } from './mockStore';

function mapDbOrder(row: Record<string, unknown>): Order {
  const rawItems = Array.isArray(row.order_items) ? (row.order_items as OrderItem[]) : [];
  return normalizeOrderMoney({
    ...(row as unknown as Order),
    items: rawItems,
  }) as Order;
}

async function fetchOrdersAndExpensesForRange(
  from: string,
  to: string
): Promise<{ orders: Order[]; expenses: Expense[] } | null> {
  const client = await getReadySupabase();
  if (!client) {
    const db = loadMockDb();
    return {
      orders: db.orders
        .filter((o) => {
          const d = o.created_at ? toPktBusinessDate(o.created_at) : o.business_date;
          return d >= from && d <= to;
        })
        .map((o) => normalizeOrderMoney(o) as Order),
      expenses: db.expenses.filter((e) => e.expense_date >= from && e.expense_date <= to),
    };
  }

  // Fetch directly from orders/expenses so dashboard & reports always agree 100% with the orders list.
  // Use explicit PKT (+05:00) day boundaries so orders placed between 00:00 and 05:00 PKT are bucketed accurately.
  const startRange = getPktDayRangeIso(from);
  const endRange = getPktDayRangeIso(to);

  const ordersQuery =
    startRange && endRange
      ? client
          .from('orders')
          .select('*, order_items(*)')
          .or(
            `and(business_date.gte.${from},business_date.lte.${to}),and(created_at.gte.${startRange.startIso},created_at.lte.${endRange.endIso})`
          )
          .order('created_at', { ascending: false })
          .limit(1000)
      : client
          .from('orders')
          .select('*, order_items(*)')
          .gte('business_date', from)
          .lte('business_date', to)
          .order('created_at', { ascending: false })
          .limit(1000);

  const expensesQuery = client
    .from('expenses')
    .select('*')
    .gte('expense_date', from)
    .lte('expense_date', to)
    .limit(1000);

  const [ordersRes, expensesRes] = await Promise.all([ordersQuery, expensesQuery]);
  if (ordersRes.error) return null;

  const orders = (ordersRes.data ?? [])
    .map((r) => mapDbOrder(r as Record<string, unknown>))
    .filter((o) => {
      const d = o.created_at ? toPktBusinessDate(o.created_at) : o.business_date;
      return d >= from && d <= to;
    });
  const expenses = expensesRes.error ? [] : ((expensesRes.data ?? []) as Expense[]);
  return { orders, expenses };
}

export const reportsService = {
  async summary(from: string, to: string): Promise<ReportSummary> {
    const direct = await fetchOrdersAndExpensesForRange(from, to);
    if (direct) {
      return computeReportSummary(direct.orders, direct.expenses);
    }

    const client = await getReadySupabase();
    if (!client) return computeReportSummary([], []);
    const { data, error } = await client.rpc('report_summary', { p_from: from, p_to: to });
    if (error) throw new Error(error.message);
    return normalizeReportSummary(data);
  },

  async daily(from: string, to: string): Promise<ReportDailyRow[]> {
    const direct = await fetchOrdersAndExpensesForRange(from, to);
    if (direct) {
      return computeReportDaily(direct.orders, direct.expenses);
    }

    const client = await getReadySupabase();
    if (!client) return [];
    const { data, error } = await client.rpc('report_daily', { p_from: from, p_to: to });
    if (error) throw new Error(error.message);
    return normalizeReportDaily(data);
  },

  async topItems(from: string, to: string, limit = 10): Promise<ReportTopItemRow[]> {
    const direct = await fetchOrdersAndExpensesForRange(from, to);
    if (direct) {
      return computeTopItems(direct.orders, limit);
    }

    const client = await getReadySupabase();
    if (!client) return [];
    const { data, error } = await client.rpc('report_top_items', {
      p_from: from,
      p_to: to,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return normalizeReportTopItems(data);
  },

  async breakdowns(from: string, to: string): Promise<{
    byPayment: Array<{ method: string; count: number; total: number }>;
    byHour: Array<{ hour: string; sales: number; orders: number }>;
  }> {
    const direct = await fetchOrdersAndExpensesForRange(from, to);
    if (!direct) return { byPayment: [], byHour: [] };
    return {
      byPayment: computePaymentBreakdown(direct.orders),
      byHour: computeHourlyBreakdown(direct.orders),
    };
  },

  async dashboardToday(): Promise<DashboardTodayData> {
    const today = getPktToday();
    const direct = await fetchOrdersAndExpensesForRange(today, today);
    if (direct) {
      const summary = computeReportSummary(direct.orders, direct.expenses);
      const newOnlineCount = direct.orders.filter(
        (o) =>
          o.source === 'online' &&
          (o.status === 'new' || o.status === 'preparing' || o.status === 'ready' || o.status === 'out_for_delivery')
      ).length;

      return {
        counter_sales: summary.counter_sales,
        online_sales: summary.online_sales,
        total_sales: summary.total_sales,
        orders_count: summary.counter_orders + summary.online_orders,
        new_online_orders: newOnlineCount,
        expenses_total: summary.expenses_total,
        net_profit: summary.net_profit,
        top_items: computeTopItems(direct.orders, 5),
      };
    }

    const client = await getReadySupabase();
    if (!client) {
      return {
        counter_sales: 0,
        online_sales: 0,
        total_sales: 0,
        orders_count: 0,
        new_online_orders: 0,
        expenses_total: 0,
        net_profit: 0,
        top_items: [],
      };
    }

    const { data, error } = await client.rpc('dashboard_today');
    if (error) throw new Error(error.message);
    return normalizeDashboardToday(data);
  },
};
