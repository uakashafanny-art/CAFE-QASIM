import { getReadySupabase } from '../lib/supabaseClient';
import { getPktToday } from '../lib/format';
import { computeReportDaily, computeReportSummary, computeTopItems } from '../lib/calculations';
import {
  normalizeDashboardToday,
  normalizeReportDaily,
  normalizeReportSummary,
  normalizeReportTopItems,
} from '../lib/rpcNormalize';
import type {
  DashboardTodayData,
  ReportDailyRow,
  ReportSummary,
  ReportTopItemRow,
} from '../types/db';
import { loadMockDb } from './mockStore';

export const reportsService = {
  async summary(from: string, to: string): Promise<ReportSummary> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      const orders = db.orders.filter((o) => o.business_date >= from && o.business_date <= to);
      const expenses = db.expenses.filter((e) => e.expense_date >= from && e.expense_date <= to);
      return computeReportSummary(orders, expenses);
    }

    const { data, error } = await client.rpc('report_summary', { p_from: from, p_to: to });
    if (error) throw new Error(error.message);
    return normalizeReportSummary(data);
  },

  async daily(from: string, to: string): Promise<ReportDailyRow[]> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      const orders = db.orders.filter((o) => o.business_date >= from && o.business_date <= to);
      const expenses = db.expenses.filter((e) => e.expense_date >= from && e.expense_date <= to);
      return computeReportDaily(orders, expenses);
    }

    const { data, error } = await client.rpc('report_daily', { p_from: from, p_to: to });
    if (error) throw new Error(error.message);
    return normalizeReportDaily(data);
  },

  async topItems(from: string, to: string, limit = 10): Promise<ReportTopItemRow[]> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      const orders = db.orders.filter((o) => o.business_date >= from && o.business_date <= to);
      return computeTopItems(orders, limit);
    }

    const { data, error } = await client.rpc('report_top_items', {
      p_from: from,
      p_to: to,
      p_limit: limit,
    });
    if (error) throw new Error(error.message);
    return normalizeReportTopItems(data);
  },

  async dashboardToday(): Promise<DashboardTodayData> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      const today = getPktToday();
      const todaysOrders = db.orders.filter((o) => o.business_date === today);
      const todaysExpenses = db.expenses.filter((e) => e.expense_date === today);

      const summary = computeReportSummary(todaysOrders, todaysExpenses);
      const newOnlineCount = todaysOrders.filter(
        (o) => o.source === 'online' && (o.status === 'new' || o.status === 'preparing')
      ).length;

      return {
        counter_sales: summary.counter_sales,
        online_sales: summary.online_sales,
        total_sales: summary.total_sales,
        orders_count: summary.counter_orders + summary.online_orders,
        new_online_orders: newOnlineCount,
        expenses_total: summary.expenses_total,
        net_profit: summary.net_profit,
        top_items: computeTopItems(todaysOrders, 5),
      };
    }

    const { data, error } = await client.rpc('dashboard_today');
    if (error) throw new Error(error.message);
    return normalizeDashboardToday(data);
  },
};
