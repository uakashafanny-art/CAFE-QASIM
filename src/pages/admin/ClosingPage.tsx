import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Wallet } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { formatRs, getPktToday } from '../../lib/format';
import { closingService } from '../../services/closingService';

export default function ClosingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [closingDate, setClosingDate] = useState(getPktToday());
  const [openingCash, setOpeningCash] = useState('0');
  const [actualCash, setActualCash] = useState('');
  const [note, setNote] = useState('');

  const numericOpening = Math.max(0, Math.round(Number(openingCash) || 0));

  const { data: expectedCash, isLoading: expLoading, error: expError } = useQuery({
    queryKey: ['closing-expected', closingDate, numericOpening],
    queryFn: () => closingService.expected(closingDate, numericOpening),
  });

  const { data: history, isLoading: histLoading, error: histError, refetch } = useQuery({
    queryKey: ['cash-closings'],
    queryFn: () => closingService.list(),
  });

  const expectedVal = expectedCash ?? 0;
  const actualVal = actualCash.trim() === '' ? null : Math.round(Number(actualCash));
  const diff = actualVal !== null ? actualVal - expectedVal : null;

  const saveMutation = useMutation({
    mutationFn: () => {
      if (actualVal === null || Number.isNaN(actualVal)) {
        throw new Error('Actual cash ginti kar ke likhein.');
      }
      return closingService.save({
        closing_date: closingDate,
        opening_cash: numericOpening,
        expected_cash: expectedVal,
        actual_cash: actualVal,
        note,
        created_by: user?.id ?? null,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cash-closings'] });
      showToast('Din ka cash closing save ho gaya', 'success');
      setNote('');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error'),
  });

  return (
    <AdminLayout title="Cash Closing — Din Ka Hisaab">
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="lg:col-span-5 bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#fb923c]" />
            <h2 className="text-base font-black text-white">Daily Cash Entry</h2>
          </div>

          <div>
            <label htmlFor="close-date" className="block text-xs font-bold text-[#d7f0e8] mb-1">
              Date
            </label>
            <input
              id="close-date"
              type="date"
              value={closingDate}
              onChange={(e) => setClosingDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm outline-none"
            />
          </div>

          <div>
            <label htmlFor="open-cash" className="block text-xs font-bold text-[#d7f0e8] mb-1">
              Subah Gallay Mein Opening Cash (Rs)
            </label>
            <input
              id="open-cash"
              type="number"
              min="0"
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm font-bold outline-none tabular-nums"
            />
          </div>

          <div className="bg-[#06231f] border border-[#0e5a4d] rounded-xl p-3.5 tabular-nums">
            <div className="text-xs text-[#a7d8cb]">Expected Cash (Opening + Sales − Expenses)</div>
            <div className="text-2xl font-black text-[#fb923c] mt-1">
              {expLoading ? '...' : formatRs(expectedVal)}
            </div>
            {expError && (
              <p className="text-xs text-[#fca5a5] mt-1">
                {expError instanceof Error ? expError.message : 'Expected cash hisaab load nahi hua.'}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="actual-cash" className="block text-xs font-bold text-[#d7f0e8] mb-1">
              Asal Ginti Wala Cash (Actual Cash Rs) *
            </label>
            <input
              id="actual-cash"
              type="number"
              required
              min="0"
              value={actualCash}
              onChange={(e) => setActualCash(e.target.value)}
              placeholder="Galla gin kar likhein"
              className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm font-bold outline-none tabular-nums focus:border-[#f97316]"
            />
          </div>

          {diff !== null && (
            <div className="bg-[#06231f] border border-[#0e5a4d] rounded-xl p-3 flex items-center justify-between text-sm tabular-nums">
              <span className="font-bold text-[#d7f0e8]">Fark (Difference)</span>
              <span
                className={`font-black ${
                  diff === 0 ? 'text-[#22c55e]' : diff > 0 ? 'text-[#38bdf8]' : 'text-[#ef4444]'
                }`}
              >
                {diff > 0 ? `+${formatRs(diff)}` : formatRs(diff)}
              </span>
            </div>
          )}

          <div>
            <label htmlFor="close-note" className="block text-xs font-bold text-[#d7f0e8] mb-1">
              Note (Optional)
            </label>
            <input
              id="close-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Maslan: Hisaab barabar"
              className="w-full px-3 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="w-full bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black text-sm py-3.5 rounded-full cursor-pointer"
          >
            {saveMutation.isPending ? 'Saving...' : 'Closing Save Karein'}
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-black text-white">Pichle Closings</h2>
          {histLoading ? (
            <div className="h-40 bg-[#08302a] rounded-2xl animate-pulse" />
          ) : histError ? (
            <ErrorState
              message={histError instanceof Error ? histError.message : 'History load nahi hui'}
              onRetry={() => refetch()}
            />
          ) : !history || history.length === 0 ? (
            <EmptyState title="Abhi koi cash closing record nahi hai" />
          ) : (
            <div className="space-y-2.5">
              {history.map((c) => (
                <div
                  key={c.id}
                  className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4 space-y-2 tabular-nums"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-black text-white text-sm">{c.closing_date}</span>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                        c.difference === 0
                          ? 'bg-[#22c55e]/20 text-[#86efac]'
                          : 'bg-[#eab308]/20 text-[#fde047]'
                      }`}
                    >
                      Diff: {c.difference > 0 ? `+${formatRs(c.difference)}` : formatRs(c.difference)}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs text-[#a7d8cb]">
                    <div>
                      Opening: <span className="text-white font-bold">{formatRs(c.opening_cash)}</span>
                    </div>
                    <div>
                      Expected: <span className="text-white font-bold">{formatRs(c.expected_cash)}</span>
                    </div>
                    <div>
                      Actual: <span className="text-[#fb923c] font-bold">{formatRs(c.actual_cash)}</span>
                    </div>
                  </div>
                  {c.note && <div className="text-xs text-[#d7f0e8]">Note: {c.note}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
