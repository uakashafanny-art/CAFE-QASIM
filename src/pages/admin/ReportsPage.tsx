import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useTheme } from '../../context/ThemeContext';
import { buildReportsCsv } from '../../lib/calculations';
import { formatRs, getPktDateDaysAgo, getPktToday } from '../../lib/format';
import { reportsService } from '../../services/reportsService';

type RangePreset = 'today' | 'yesterday' | 'week' | 'month' | 'custom';

export default function ReportsPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const today = getPktToday();
  const [preset, setPreset] = useState<RangePreset>('week');
  const [from, setFrom] = useState(getPktDateDaysAgo(6));
  const [to, setTo] = useState(today);

  const applyPreset = (next: RangePreset) => {
    setPreset(next);
    if (next === 'today') {
      setFrom(today);
      setTo(today);
    } else if (next === 'yesterday') {
      const y = getPktDateDaysAgo(1);
      setFrom(y);
      setTo(y);
    } else if (next === 'week') {
      setFrom(getPktDateDaysAgo(6));
      setTo(today);
    } else if (next === 'month') {
      setFrom(getPktDateDaysAgo(29));
      setTo(today);
    }
  };

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['reports', from, to],
    queryFn: async () => {
      const [summary, daily, topItems, breakdowns] = await Promise.all([
        reportsService.summary(from, to),
        reportsService.daily(from, to),
        reportsService.topItems(from, to, 10),
        reportsService.breakdowns(from, to),
      ]);
      return { summary, daily, topItems, breakdowns };
    },
  });

  const handleDownloadCsv = () => {
    if (!data) return;
    const csv = buildReportsCsv({
      from,
      to,
      summary: data.summary,
      daily: data.daily,
      topItems: data.topItems,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cafe-qasim-report-${from}-to-${to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout title="Reports — Sale & Munafa (PKT)">
      <div className="space-y-5">
        {/* Controls */}
        <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['today', 'Aaj'],
                ['yesterday', 'Kal'],
                ['week', 'Is Hafte'],
                ['month', 'Is Mahine'],
                ['custom', 'Custom'],
              ] as Array<[RangePreset, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => applyPreset(key)}
                className={`px-3.5 py-2 rounded-full text-xs font-extrabold cursor-pointer ${
                  preset === key
                    ? 'bg-[var(--accent-strong)] text-white'
                    : 'bg-[var(--surface-2)] text-[var(--nav-text)] border border-[var(--border)]'
                }`}
              >
                {label}
              </button>
            ))}

            {preset === 'custom' && (
              <div className="flex items-center gap-2 ml-1">
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-xs outline-none focus:border-[var(--accent)]"
                />
                <span className="text-xs text-[var(--muted)]">to</span>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-xs outline-none focus:border-[var(--accent)]"
                />
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!data}
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 bg-[var(--success)] hover:bg-[var(--success-hover)] text-[var(--success-fg)] font-black text-xs px-4 py-2.5 rounded-full cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV / Excel</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] hover:opacity-90 border border-[var(--border)] text-[var(--text)] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="h-64 bg-[var(--skeleton-bg)] border border-[var(--border)] rounded-2xl animate-pulse" />
        ) : error ? (
          <ErrorState
            message={error instanceof Error ? error.message : 'Reports load nahi ho sakin'}
            onRetry={() => refetch()}
          />
        ) : data ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="text-xs font-bold text-[var(--muted)]">Counter Sale</div>
                <div className="text-xl font-black text-[var(--text)] mt-1 tabular-nums">
                  {formatRs(data.summary.counter_sales)}
                </div>
                <div className="text-[11px] text-[var(--muted)] tabular-nums">
                  {data.summary.counter_orders} bills
                </div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="text-xs font-bold text-[var(--muted)]">Online Sale</div>
                <div className="text-xl font-black text-[var(--text)] mt-1 tabular-nums">
                  {formatRs(data.summary.online_sales)}
                </div>
                <div className="text-[11px] text-[var(--muted)] tabular-nums">
                  {data.summary.online_orders} orders
                </div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="text-xs font-bold text-[var(--muted)]">Total Sale</div>
                <div className="text-xl font-black text-[var(--price)] mt-1 tabular-nums">
                  {formatRs(data.summary.total_sales)}
                </div>
                <div className="text-[11px] text-[var(--muted)] tabular-nums">
                  {data.summary.cancelled_orders} cancelled
                </div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="text-xs font-bold text-[var(--muted)]">Expenses</div>
                <div className="text-xl font-black text-[var(--danger-text)] mt-1 tabular-nums">
                  {formatRs(data.summary.expenses_total)}
                </div>
                <div className="text-[11px] text-[var(--muted)]">Kharchay</div>
              </div>

              <div className="col-span-2 lg:col-span-1 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="text-xs font-bold text-[var(--muted)]">Gross Profit (Sale − Expenses)</div>
                <div
                  className={`text-xl font-black mt-1 tabular-nums ${
                    data.summary.net_profit >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                  }`}
                >
                  {formatRs(data.summary.net_profit)}
                </div>
                <div className="text-[11px] text-[var(--muted)]">Item food cost alag darj karne par asli Net Profit milega</div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <h2 className="text-base font-black text-[var(--text)] mb-3">Rozana Counter vs Online Sale</h2>
                {data.daily.length === 0 ? (
                  <EmptyState title="Is range mein koi sale data nahi hai" />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.daily}>
                        <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#0e5a4d' : '#e7ded5'} />
                        <XAxis dataKey="day" stroke={isDark ? '#a7d8cb' : '#6b625b'} fontSize={11} />
                        <YAxis stroke={isDark ? '#a7d8cb' : '#6b625b'} fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: isDark ? '#06231f' : '#ffffff',
                            borderColor: isDark ? '#0e5a4d' : '#e7ded5',
                            color: isDark ? '#ffffff' : '#1c1917',
                            borderRadius: '12px',
                          }}
                        />
                        <Legend />
                        <Bar dataKey="counter_sales" name="Counter" fill="#f97316" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="online_sales" name="Online" fill="#0284c7" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="expenses" name="Expenses" fill="#dc2626" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <h2 className="text-base font-black text-[var(--text)] mb-3">Top 10 Selling Items</h2>
                {data.topItems.length === 0 ? (
                  <EmptyState title="Koi item data nahi" />
                ) : (
                  <div className="divide-y divide-[var(--border)] max-h-64 overflow-y-auto pr-1 text-sm tabular-nums">
                    {data.topItems.map((it, idx) => (
                      <div key={it.name} className="py-2 flex items-center justify-between gap-2">
                        <span className="font-bold text-[var(--text)] truncate">
                          {idx + 1}. {it.name}
                        </span>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-[var(--muted)]">{it.qty} qty</span>
                          <span className="font-black text-[var(--price)]">{formatRs(it.revenue)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Payment Method & Hourly Breakdowns */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <h2 className="text-base font-black text-[var(--text)] mb-3">Payment Method Breakdown</h2>
                {data.breakdowns.byPayment.length === 0 ? (
                  <EmptyState title="Koi payment data nahi" />
                ) : (
                  <div className="space-y-2.5 text-sm tabular-nums">
                    {data.breakdowns.byPayment.map((row) => (
                      <div
                        key={row.method}
                        className="flex items-center justify-between gap-3 rounded-xl bg-[var(--citem-bg)] border border-[var(--border)] px-3.5 py-2.5"
                      >
                        <div>
                          <div className="font-black text-[var(--text)] uppercase">{row.method}</div>
                          <div className="text-[11px] text-[var(--muted)]">{row.count} bills/orders</div>
                        </div>
                        <div className="font-black text-[var(--price)]">{formatRs(row.total)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <h2 className="text-base font-black text-[var(--text)] mb-3">Hourly Sales (PKT)</h2>
                {data.breakdowns.byHour.length === 0 ? (
                  <EmptyState title="Koi hourly sale data nahi" />
                ) : (
                  <div className="divide-y divide-[var(--border)] max-h-56 overflow-y-auto pr-1 text-sm tabular-nums">
                    {data.breakdowns.byHour.map((row) => (
                      <div key={row.hour} className="py-2 flex items-center justify-between gap-2">
                        <span className="font-bold text-[var(--text)]">{row.hour}</span>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-[var(--muted)]">{row.orders} orders</span>
                          <span className="font-black text-[var(--price)]">{formatRs(row.sales)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
