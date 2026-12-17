import { getReadySupabase } from '../lib/supabaseClient';
import { computeReportSummary } from '../lib/calculations';
import { normalizeExpectedCash } from '../lib/rpcNormalize';
import type { CashClosing } from '../types/db';
import { loadMockDb, updateMockDb } from './mockStore';

export const closingService = {
  async expected(date: string, openingCash: number): Promise<number> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      const dayOrders = db.orders.filter((o) => o.business_date === date);
      const dayExpenses = db.expenses.filter((e) => e.expense_date === date);
      const summary = computeReportSummary(dayOrders, dayExpenses);
      return Math.round(openingCash + summary.counter_sales + summary.online_sales - summary.expenses_total);
    }

    const { data, error } = await client.rpc('closing_expected', {
      p_date: date,
      p_opening_cash: Math.round(openingCash),
    });
    if (error) throw new Error(error.message);
    return normalizeExpectedCash(data);
  },

  async list(): Promise<CashClosing[]> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      return [...db.cash_closings].sort((a, b) => b.closing_date.localeCompare(a.closing_date));
    }

    const { data, error } = await client
      .from('cash_closings')
      .select('*')
      .order('closing_date', { ascending: false })
      .limit(30);

    if (error) throw new Error(error.message);
    return (data ?? []) as CashClosing[];
  },

  async save(input: {
    closing_date: string;
    opening_cash: number;
    expected_cash: number;
    actual_cash: number;
    note?: string | null;
    created_by?: string | null;
  }): Promise<CashClosing> {
    const client = await getReadySupabase();
    if (!client) {
      let saved!: CashClosing;
      updateMockDb((db) => {
        const existing = db.cash_closings.find((c) => c.closing_date === input.closing_date);
        const diff = Math.round(input.actual_cash) - Math.round(input.expected_cash);
        if (existing) {
          saved = {
            ...existing,
            opening_cash: Math.round(input.opening_cash),
            expected_cash: Math.round(input.expected_cash),
            actual_cash: Math.round(input.actual_cash),
            difference: diff,
            note: input.note?.trim() || null,
          };
          return {
            ...db,
            cash_closings: db.cash_closings.map((c) => (c.closing_date === input.closing_date ? saved : c)),
          };
        }
        const id = db.nextId + 1;
        saved = {
          id,
          closing_date: input.closing_date,
          opening_cash: Math.round(input.opening_cash),
          expected_cash: Math.round(input.expected_cash),
          actual_cash: Math.round(input.actual_cash),
          difference: diff,
          note: input.note?.trim() || null,
          created_by: input.created_by ?? 'owner-1',
          created_at: new Date().toISOString(),
        };
        return {
          ...db,
          nextId: id,
          cash_closings: [saved, ...db.cash_closings],
        };
      });
      return saved;
    }

    const { data, error } = await client
      .from('cash_closings')
      .upsert(
        {
          closing_date: input.closing_date,
          opening_cash: Math.round(input.opening_cash),
          expected_cash: Math.round(input.expected_cash),
          actual_cash: Math.round(input.actual_cash),
          note: input.note?.trim() || null,
        },
        { onConflict: 'closing_date' }
      )
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as CashClosing;
  },
};
