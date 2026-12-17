import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ConfirmDialog, EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatRs, getPktToday } from '../../lib/format';
import { expensesService } from '../../services/expensesService';
import type { Expense, ExpenseCategory } from '../../types/db';

const EXPENSE_CATS: ExpenseCategory[] = ['Samaan', 'Tankhwah', 'Bijli/Gas', 'Kiraya', 'Other'];

export default function ExpensesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedDate, setSelectedDate] = useState(getPktToday());
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Samaan');
  const [note, setNote] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const { data: expenses, isLoading, error, refetch } = useQuery({
    queryKey: ['expenses', selectedDate],
    queryFn: () => expensesService.listByDateRange(selectedDate, selectedDate),
  });

  const addMutation = useMutation({
    mutationFn: () =>
      expensesService.create({
        expense_date: selectedDate,
        title,
        category,
        amount: Number(amount),
        note,
        created_by: user?.id ?? null,
      }),
    onSuccess: () => {
      setTitle('');
      setAmount('');
      setNote('');
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
      showToast('Kharcha save ho gaya', 'success');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => expensesService.remove(id),
    onSuccess: () => {
      setDeleteTarget(null);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
      showToast('Kharcha delete ho gaya', 'info');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Delete fail ho gaya', 'error'),
  });

  const dayTotal = (expenses ?? []).reduce((s, e) => s + e.amount, 0);

  return (
    <AdminLayout title="Expenses — Rozana Kharchay">
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMutation.mutate();
          }}
          className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-3.5"
        >
          <h2 className="text-base font-black text-[var(--text)] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[var(--accent-strong)]" />
            Naya Kharcha Likhein
          </h2>

          <div>
            <label htmlFor="exp-date" className="block text-xs font-bold text-[var(--soft)] mb-1">
              Date
            </label>
            <input
              id="exp-date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="exp-title" className="block text-xs font-bold text-[var(--soft)] mb-1">
              Kharchay Ka Naam *
            </label>
            <input
              id="exp-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Maslan: Chicken / Sabzi / Gas"
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exp-amount" className="block text-xs font-bold text-[var(--soft)] mb-1">
                Raqam (Rs) *
              </label>
              <input
                id="exp-amount"
                type="number"
                required
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none tabular-nums focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label htmlFor="exp-cat" className="block text-xs font-bold text-[var(--soft)] mb-1">
                Category
              </label>
              <select
                id="exp-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none focus:border-[var(--accent)]"
              >
                {EXPENSE_CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="exp-note" className="block text-xs font-bold text-[var(--soft)] mb-1">
              Note (Optional)
            </label>
            <input
              id="exp-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tafseel..."
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <button
            type="submit"
            disabled={addMutation.isPending}
            className="w-full bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-sm py-3 rounded-full cursor-pointer"
          >
            {addMutation.isPending ? 'Saving...' : 'Kharcha Save Karein'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-[var(--muted)]">Selected Date Total ({selectedDate})</div>
              <div className="text-2xl font-black text-[var(--price)] tabular-nums">{formatRs(dayTotal)}</div>
            </div>
            <div className="text-xs text-[var(--muted)] tabular-nums">{(expenses ?? []).length} entries</div>
          </div>

          {isLoading ? (
            <div className="h-40 bg-[var(--skeleton-bg)] border border-[var(--border)] rounded-2xl animate-pulse" />
          ) : error ? (
            <ErrorState
              message={error instanceof Error ? error.message : 'Expenses load nahi hue'}
              onRetry={() => refetch()}
            />
          ) : !expenses || expenses.length === 0 ? (
            <EmptyState title="Is din koi kharcha darj nahi hai" />
          ) : (
            <div className="space-y-2.5">
              {expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[var(--text)] text-sm">{exp.title}</div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      {exp.category}
                      {exp.note ? ` · ${exp.note}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-black text-[var(--price)] text-base tabular-nums">
                      {formatRs(exp.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(exp)}
                      aria-label={`Delete ${exp.title}`}
                      className="p-2 rounded-lg bg-[var(--surface-2)] hover:bg-[var(--danger-soft)] text-[var(--danger-text)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Kharcha Delete Karein?"
        message={`Kya aap "${deleteTarget?.title}" (${formatRs(deleteTarget?.amount)}) ko delete karna chahte hain?`}
        confirmLabel="Delete Karein"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
      />
    </AdminLayout>
  );
}
