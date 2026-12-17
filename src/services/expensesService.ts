import { getReadySupabase } from '../lib/supabaseClient';
import type { Expense, ExpenseCategory } from '../types/db';
import { loadMockDb, updateMockDb } from './mockStore';

export const expensesService = {
  async listByDateRange(from: string, to: string): Promise<Expense[]> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      return db.expenses
        .filter((e) => e.expense_date >= from && e.expense_date <= to)
        .sort((a, b) => b.expense_date.localeCompare(a.expense_date) || b.id - a.id);
    }

    const { data, error } = await client
      .from('expenses')
      .select('*')
      .gte('expense_date', from)
      .lte('expense_date', to)
      .order('expense_date', { ascending: false })
      .order('id', { ascending: false });

    if (error) throw new Error(error.message);
    return (data ?? []) as Expense[];
  },

  async create(input: {
    expense_date: string;
    title: string;
    category: ExpenseCategory;
    amount: number;
    note?: string | null;
    created_by?: string | null;
  }): Promise<Expense> {
    if (!input.title.trim()) throw new Error('Kharchay ka naam likhein.');
    if (!(input.amount > 0)) throw new Error('Raqam 0 se zyada honi chahiye.');

    const client = await getReadySupabase();
    if (!client) {
      let created!: Expense;
      updateMockDb((db) => {
        const id = db.nextId + 1;
        created = {
          id,
          expense_date: input.expense_date,
          title: input.title.trim(),
          category: input.category,
          amount: Math.round(input.amount),
          note: input.note?.trim() || null,
          created_by: input.created_by ?? 'owner-1',
          created_at: new Date().toISOString(),
        };
        return { ...db, nextId: id, expenses: [created, ...db.expenses] };
      });
      return created;
    }

    const { data, error } = await client
      .from('expenses')
      .insert({
        expense_date: input.expense_date,
        title: input.title.trim(),
        category: input.category,
        amount: Math.round(input.amount),
        note: input.note?.trim() || null,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Expense;
  },

  async remove(id: number): Promise<void> {
    const client = await getReadySupabase();
    if (!client) {
      updateMockDb((db) => ({
        ...db,
        expenses: db.expenses.filter((e) => e.id !== id),
      }));
      return;
    }

    const { error } = await client.from('expenses').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },
};
