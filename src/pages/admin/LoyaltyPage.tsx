import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Gift, MessageCircle, Plus, Save, Search, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { buildCustomerOrderWhatsAppUrl } from '../../lib/customerPhoneWa';
import { formatPktDateTime, formatRs } from '../../lib/format';
import {
  DEFAULT_LOYALTY_CONFIG,
  computeLoyaltySummaryStats,
  getLoyaltyTier,
  type LoyaltyAccount,
} from '../../lib/loyalty';
import { loyaltyService } from '../../services/loyaltyService';

export default function LoyaltyPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  // Config editor state
  const [enabled, setEnabled] = useState(true);
  const [earnPerRs, setEarnPerRs] = useState('100');
  const [pointValueRs, setPointValueRs] = useState('5');
  const [minRedeem, setMinRedeem] = useState('20');
  const [maxDiscountPct, setMaxDiscountPct] = useState('50');

  // Adjustment modal state
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjPhone, setAdjPhone] = useState('');
  const [adjName, setAdjName] = useState('');
  const [adjDelta, setAdjDelta] = useState('10');
  const [adjReason, setAdjReason] = useState('');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-loyalty', search],
    queryFn: () => loyaltyService.listAccounts(search),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['admin-loyalty-tx', selectedPhone],
    queryFn: () => loyaltyService.listTransactions(selectedPhone ?? undefined, 30),
  });

  const config = data?.config ?? DEFAULT_LOYALTY_CONFIG;
  const accounts = data?.accounts ?? [];
  const storageMode = data?.storage ?? 'local';

  useEffect(() => {
    if (!data?.config) return;
    setEnabled(data.config.loyalty_enabled);
    setEarnPerRs(String(data.config.loyalty_earn_per_rs));
    setPointValueRs(String(data.config.loyalty_point_value_rs));
    setMinRedeem(String(data.config.loyalty_min_redeem_points));
    setMaxDiscountPct(String(data.config.loyalty_max_discount_pct));
  }, [data?.config]);

  const stats = useMemo(
    () => computeLoyaltySummaryStats(accounts, config),
    [accounts, config]
  );

  const saveConfigMutation = useMutation({
    mutationFn: () =>
      loyaltyService.updateConfig({
        loyalty_enabled: enabled,
        loyalty_earn_per_rs: Number(earnPerRs) || 100,
        loyalty_point_value_rs: Number(pointValueRs) || 5,
        loyalty_min_redeem_points: Number(minRedeem) || 20,
        loyalty_max_discount_pct: Number(maxDiscountPct) || 50,
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-loyalty'] });
      showToast(
        res.storage === 'supabase'
          ? 'Loyalty rules Supabase mein save ho gayin'
          : 'Loyalty rules local save ho gayin (migration 005 run karne par central sync hoga)',
        'success'
      );
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error'),
  });

  const adjustMutation = useMutation({
    mutationFn: () =>
      loyaltyService.adjustPoints({
        phone: adjPhone,
        customerName: adjName,
        delta: Number(adjDelta) || 0,
        reason: adjReason,
        staffUser: user ? { id: user.id, full_name: user.full_name } : undefined,
      }),
    onSuccess: (updated: LoyaltyAccount) => {
      queryClient.invalidateQueries({ queryKey: ['admin-loyalty'] });
      queryClient.invalidateQueries({ queryKey: ['admin-loyalty-tx'] });
      setAdjustOpen(false);
      setAdjPhone('');
      setAdjName('');
      setAdjDelta('10');
      setAdjReason('');
      setSelectedPhone(updated.phone);
      showToast(`${updated.phone} ka balance update ho gaya (${updated.points_balance} pts)`, 'success');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Adjust fail ho gaya', 'error'),
  });

  const openAdjustFor = (acc?: LoyaltyAccount) => {
    setAdjPhone(acc?.phone ?? '');
    setAdjName(acc?.customer_name ?? '');
    setAdjDelta('10');
    setAdjReason('');
    setAdjustOpen(true);
  };

  return (
    <AdminLayout title="Loyalty Rewards Program">
      <div className="space-y-5">
        {/* Honest storage status */}
        {storageMode === 'local' && (
          <div className="rounded-2xl bg-[var(--warning-soft)] border border-[var(--warning-border)] px-4 py-3 text-xs font-bold text-[var(--warning-text)]">
            Abhi local browser storage mode active hai. Tamam devices par sync ke liye Supabase SQL Editor mein{' '}
            <code className="font-mono">supabase/migrations/005_loyalty_program.sql</code> run karein.
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="text-xs font-bold text-[var(--muted)]">Total Members</div>
            <div className="text-2xl font-black text-[var(--text)] mt-1 tabular-nums">{stats.totalMembers}</div>
            <div className="text-[11px] text-[var(--muted)]">Active phone numbers</div>
          </div>
          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="text-xs font-bold text-[var(--muted)]">Points Liability</div>
            <div className="text-2xl font-black text-[var(--price)] mt-1 tabular-nums">
              {stats.activePointsPool} pts
            </div>
            <div className="text-[11px] text-[var(--muted)] tabular-nums">
              ≈ {formatRs(stats.liabilityRs)} discount pool
            </div>
          </div>
          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="text-xs font-bold text-[var(--muted)]">Lifetime Earned</div>
            <div className="text-2xl font-black text-[var(--success)] mt-1 tabular-nums">{stats.totalEarned}</div>
            <div className="text-[11px] text-[var(--muted)]">Total points issued</div>
          </div>
          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="text-xs font-bold text-[var(--muted)]">Total Redeemed</div>
            <div className="text-2xl font-black text-[var(--text)] mt-1 tabular-nums">{stats.totalRedeemed}</div>
            <div className="text-[11px] text-[var(--muted)] tabular-nums">
              ≈ {formatRs(stats.totalRedeemed * config.loyalty_point_value_rs)} saved
            </div>
          </div>
        </div>

        {/* Rules Configuration */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveConfigMutation.mutate();
          }}
          className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#f97316]/15 text-[var(--accent-strong)] flex items-center justify-center">
                <Gift className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-[var(--text)]">Loyalty Rules &amp; Rates</h2>
                <p className="text-xs text-[var(--muted)]">
                  Customer har {formatRs(Number(earnPerRs) || 100)} kharch par 1 pt kamayega · 1 pt = {formatRs(Number(pointValueRs) || 5)} off
                </p>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer bg-[var(--citem-bg)] border border-[var(--border)] px-3.5 py-2 rounded-full">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="accent-[var(--success)] w-4 h-4"
              />
              <span className={`text-xs font-black ${enabled ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                {enabled ? 'Program ON' : 'Program OFF'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Rs per 1 Point Earned</label>
              <input
                type="number"
                min="10"
                max="10000"
                value={earnPerRs}
                onChange={(e) => setEarnPerRs(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">1 Point Value (Rs Off)</label>
              <input
                type="number"
                min="1"
                max="500"
                value={pointValueRs}
                onChange={(e) => setPointValueRs(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Min Points to Redeem</label>
              <input
                type="number"
                min="1"
                max="10000"
                value={minRedeem}
                onChange={(e) => setMinRedeem(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Max Bill Discount (%)</label>
              <input
                type="number"
                min="5"
                max="100"
                value={maxDiscountPct}
                onChange={(e) => setMaxDiscountPct(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={saveConfigMutation.isPending}
              className="inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-xs sm:text-sm px-5 py-2.5 rounded-full cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saveConfigMutation.isPending ? 'Saving...' : 'Rules Save Karein'}</span>
            </button>

            <button
              type="button"
              onClick={() => openAdjustFor()}
              className="inline-flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-xs sm:text-sm px-5 py-2.5 rounded-full cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[var(--accent-strong)]" />
              <span>Manual Points Add / Adjust</span>
            </button>
          </div>
        </form>

        {/* Members List & Ledger */}
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h2 className="text-base font-black text-[var(--text)]">Members ({accounts.length})</h2>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Phone ya naam search..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="h-44 bg-[var(--skeleton-bg)] rounded-xl animate-pulse" />
            ) : error ? (
              <ErrorState
                message={error instanceof Error ? error.message : 'Loyalty data load nahi hua'}
                onRetry={() => refetch()}
              />
            ) : accounts.length === 0 ? (
              <EmptyState
                title="Abhi koi loyalty member nahi hai"
                description="Completed orders ya manual bonus se phone numbers yahan dikhenge."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                      <th className="py-2 pr-3 font-bold">Customer</th>
                      <th className="py-2 pr-3 font-bold">Tier</th>
                      <th className="py-2 pr-3 font-bold">Orders</th>
                      <th className="py-2 pr-3 font-bold">Balance</th>
                      <th className="py-2 font-bold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {accounts.map((acc) => {
                      const tier = getLoyaltyTier(acc.lifetime_earned);
                      const isSel = selectedPhone === acc.phone;
                      return (
                        <tr
                          key={acc.phone}
                          className={isSel ? 'bg-[var(--surface-2)]/70' : 'hover:bg-[var(--citem-bg)]'}
                        >
                          <td className="py-2.5 pr-3">
                            <div className="flex items-start gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedPhone(isSel ? null : acc.phone)}
                                className="text-left cursor-pointer"
                              >
                                <div className="font-black text-[var(--text)]">{acc.phone}</div>
                                <div className="text-[11px] text-[var(--muted)]">{acc.customer_name || 'Guest'}</div>
                              </button>
                              {(() => {
                                const waUrl = buildCustomerOrderWhatsAppUrl({
                                  phone: acc.phone,
                                  customerName: acc.customer_name,
                                  cafeName: 'Cafe Qasim',
                                });
                                return waUrl ? (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    data-testid="admin-customer-wa-link"
                                    aria-label={`WhatsApp ${acc.phone}`}
                                    title="WhatsApp par message bhejein"
                                    className="mt-0.5 p-1.5 rounded-lg bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] hover:opacity-85 shrink-0"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                  </a>
                                ) : null;
                              })()}
                            </div>
                          </td>
                          <td className="py-2.5 pr-3">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] font-bold text-[var(--accent-strong)]">
                              <Award className="w-3 h-3" />
                              {tier.name}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 text-[var(--soft)]">
                            {acc.orders_count} · {formatRs(acc.total_spent)}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="font-black text-[var(--price)]">{acc.points_balance} pts</div>
                            <div className="text-[11px] text-[var(--muted)]">
                              {formatRs(acc.points_balance * config.loyalty_point_value_rs)}
                            </div>
                          </td>
                          <td className="py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => openAdjustFor(acc)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-bold text-[var(--text)] hover:border-[var(--accent-strong)] cursor-pointer"
                            >
                              Adjust
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-black text-[var(--text)]">
                {selectedPhone ? `History: ${selectedPhone}` : 'Recent Points Activity'}
              </h2>
              {selectedPhone && (
                <button
                  type="button"
                  onClick={() => setSelectedPhone(null)}
                  className="text-[11px] font-bold text-[var(--accent-strong)] hover:underline cursor-pointer"
                >
                  Sab Dekhein
                </button>
              )}
            </div>

            {transactions.length === 0 ? (
              <p className="text-xs text-[var(--muted)] py-6 text-center">Abhi koi points transaction nahi hai.</p>
            ) : (
              <div className="divide-y divide-[var(--border)] max-h-[420px] overflow-y-auto pr-1 text-xs tabular-nums">
                {transactions.map((tx) => {
                  const pos = tx.points > 0;
                  return (
                    <div key={tx.id} className="py-2.5 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--text)] truncate">{tx.phone}</div>
                        <div className="text-[11px] text-[var(--muted)] truncate">{tx.note || tx.tx_type}</div>
                        <div className="text-[10px] text-[var(--muted)] opacity-75">
                          {formatPktDateTime(tx.created_at)}
                        </div>
                      </div>
                      <span
                        className={`font-black shrink-0 ${
                          pos ? 'text-[var(--success)]' : 'text-[var(--danger-text)]'
                        }`}
                      >
                        {pos ? `+${tx.points}` : tx.points}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Adjust Points Modal */}
      {adjustOpen && (
        <div
          className="fixed inset-0 z-[95] bg-[var(--overlay-bg)] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAdjustOpen(false);
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              adjustMutation.mutate();
            }}
            className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-[var(--text)]">Points Add / Adjust Karein</h3>
              <button
                type="button"
                onClick={() => setAdjustOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Customer Phone *</label>
              <input
                type="tel"
                required
                value={adjPhone}
                onChange={(e) => setAdjPhone(e.target.value)}
                placeholder="03xx xxxxxxx"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-sm text-[var(--text)] tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Customer Name (Optional)</label>
              <input
                type="text"
                value={adjName}
                onChange={(e) => setAdjName(e.target.value)}
                placeholder="Maslan: Ahmed Raza"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">
                Points (+ add / - deduct) *
              </label>
              <input
                type="number"
                required
                value={adjDelta}
                onChange={(e) => setAdjDelta(e.target.value)}
                placeholder="Maslan: 20 ya -10"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-sm text-[var(--text)] font-bold tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Wajah (Reason) *</label>
              <input
                type="text"
                required
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder="Maslan: Welcome bonus / Regular customer reward"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdjustOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={adjustMutation.isPending}
                className="px-5 py-2.5 rounded-xl bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {adjustMutation.isPending ? 'Saving...' : 'Save Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
