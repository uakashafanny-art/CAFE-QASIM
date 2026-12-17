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
import { AiBusinessAdvisorPanel } from '../../components/admin/AiBusinessAdvisorPanel';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { buildReportsCsv } from '../../lib/calculations';
import { formatRs, getPktDateDaysAgo, getPktToday } from '../../lib/format';
import { reportsService } from '../../services/reportsService';

type RangePreset = 'today' | 'yesterday' | 'week' | 'month' | 'custom';

export default function ReportsPage() {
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
      const [summary, daily, topItems] = await Promise.all([
        reportsService.summary(from, to),
        reportsService.daily(from, to),
        reportsService.topItems(from, to, 10),
      ]);
      return { summary, daily, topItems };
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
    <AdminLayout title="Reports — Sale & Munafa">
      <div className="space-y-5">
        {/* Controls */}
        <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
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
                  preset === key ? 'bg-[#f97316] text-white' : 'bg-[#0b453c] text-[#d7f0e8]'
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
                  className="px-2.5 py-1.5 rounded-lg bg-[#06231f] border border-[#0e5a4d] text-white text-xs"
                />
                <span className="text-xs text-[#a7d8cb]">to</span>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#06231f] border border-[#0e5a4d] text-white text-xs"
                />
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={!data}
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 bg-[#22c55e] hover:bg-[#16a34a] text-[#06231f] font-black text-xs px-4 py-2.5 rounded-full cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="h-64 bg-[#08302a] rounded-2xl animate-pulse" />
        ) : error ? (
          <ErrorState message="Reports load nahi ho sakin" onRetry={() => refetch()} />
        ) : data ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="text-xs font-bold text-[#a7d8cb]">Counter Sale</div>
                <div className="text-xl font-black text-white mt-1 tabular-nums">
                  {formatRs(data.summary.counter_sales)}
                </div>
                <div className="text-[11px] text-[#a7d8cb] tabular-nums">
                  {data.summary.counter_orders} bills
                </div>
              </div>

              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="text-xs font-bold text-[#a7d8cb]">Online Sale</div>
                <div className="text-xl font-black text-white mt-1 tabular-nums">
                  {formatRs(data.summary.online_sales)}
                </div>
                <div className="text-[11px] text-[#a7d8cb] tabular-nums">
                  {data.summary.online_orders} orders
                </div>
              </div>

              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="text-xs font-bold text-[#a7d8cb]">Total Sale</div>
                <div className="text-xl font-black text-[#fb923c] mt-1 tabular-nums">
                  {formatRs(data.summary.total_sales)}
                </div>
                <div className="text-[11px] text-[#a7d8cb] tabular-nums">
                  {data.summary.cancelled_orders} cancelled
                </div>
              </div>

              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="text-xs font-bold text-[#a7d8cb]">Expenses</div>
                <div className="text-xl font-black text-[#fca5a5] mt-1 tabular-nums">
                  {formatRs(data.summary.expenses_total)}
                </div>
                <div className="text-[11px] text-[#a7d8cb]">Kharchay</div>
              </div>

              <div className="col-span-2 lg:col-span-1 bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="text-xs font-bold text-[#a7d8cb]">Net Profit</div>
                <div
                  className={`text-xl font-black mt-1 tabular-nums ${
                    data.summary.net_profit >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                  }`}
                >
                  {formatRs(data.summary.net_profit)}
                </div>
                <div className="text-[11px] text-[#a7d8cb]">Sale − Kharchay</div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid lg:grid-cols-2 gap-4">
              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <h2 className="text-base font-black text-white mb-3">Rozana Counter vs Online Sale</h2>
                {data.daily.length === 0 ? (
                  <EmptyState title="Is range mein koi sale data nahi hai" />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.daily}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#0e5a4d" />
                        <XAxis dataKey="day" stroke="#a7d8cb" fontSize={11} />
                        <YAxis stroke="#a7d8cb" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#06231f',
                            borderColor: '#0e5a4d',
                            color: '#ffffff',
                          }}
                        />
                        <Legend />
                        <Bar dataKey="counter_sales" name="Counter" fill="#f97316" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="online_sales" name="Online" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <h2 className="text-base font-black text-white mb-3">Top 10 Selling Items</h2>
                {data.topItems.length === 0 ? (
                  <EmptyState title="Koi item data nahi" />
                ) : (
                  <div className="divide-y divide-[#0e5a4d] max-h-64 overflow-y-auto pr-1 text-sm tabular-nums">
                    {data.topItems.map((it, idx) => (
                      <div key={it.name} className="py-2 flex items-center justify-between gap-2">
                        <span className="font-bold text-white truncate">
                          {idx + 1}. {it.name}
                        </span>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-[#a7d8cb]">{it.qty} qty</span>
                          <span className="font-black text-[#fb923c]">{formatRs(it.revenue)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <AiBusinessAdvisorPanel
              metrics={{
                range: `${from} to ${to}`,
                summary: data.summary,
                daily: data.daily,
                topItems: data.topItems,
              }}
            />
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
