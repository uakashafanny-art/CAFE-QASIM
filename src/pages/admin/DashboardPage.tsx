import { useQuery } from '@tanstack/react-query';
import {
  Banknote,
  Calculator,
  ClipboardList,
  Receipt,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { formatRs } from '../../lib/format';
import { reportsService } from '../../services/reportsService';

export default function DashboardPage() {
  const { user } = useAuth();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard-today', user?.id],
    queryFn: () => reportsService.dashboardToday(),
    enabled: Boolean(user),
    refetchInterval: 20000,
  });

  const topItems = Array.isArray(data?.top_items) ? data.top_items : [];
  const totalSales = Number(data?.total_sales ?? 0) || 0;
  const counterSales = Number(data?.counter_sales ?? 0) || 0;
  const onlineSales = Number(data?.online_sales ?? 0) || 0;
  const ordersCount = Number(data?.orders_count ?? 0) || 0;
  const newOnlineOrders = Number(data?.new_online_orders ?? 0) || 0;
  const expensesTotal = Number(data?.expenses_total ?? 0) || 0;
  const netProfit = Number(data?.net_profit ?? 0) || 0;

  return (
    <AdminLayout title="Dashboard — Aaj Ka Hisaab">
      <div className="space-y-6">
        {/* Quick Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--muted)]">
            Counter sale, online sale, kharchay aur top items ka mukammal summary.
          </p>
          <div className="flex gap-2.5">
            <Link
              to="/admin/pos"
              className="inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-4 py-2.5 rounded-full"
            >
              <Calculator className="w-4 h-4" />
              <span>Counter POS Kholen</span>
            </Link>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm px-4 py-2.5 rounded-full hover:opacity-90"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Orders Dekhein</span>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-28 bg-[var(--skeleton-bg)] rounded-2xl animate-pulse border border-[var(--border)]" />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            message={error instanceof Error ? error.message : 'Dashboard load nahi ho saka.'}
            onRetry={() => refetch()}
          />
        ) : data ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                  <span>Aaj Ki Total Sale</span>
                  <TrendingUp className="w-4 h-4 text-[var(--accent-strong)]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[var(--price)] mt-2 tabular-nums">
                  {formatRs(totalSales)}
                </div>
                <div className="text-xs text-[var(--muted)] mt-1 tabular-nums">{ordersCount} orders</div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                  <span>Counter Sale</span>
                  <Calculator className="w-4 h-4 text-[var(--success)]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[var(--text)] mt-2 tabular-nums">
                  {formatRs(counterSales)}
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">Counter POS bills</div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                  <span>Online Sale (Delivered)</span>
                  <ShoppingBag className="w-4 h-4 text-[var(--info-text)]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[var(--text)] mt-2 tabular-nums">
                  {formatRs(onlineSales)}
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">Cash on Delivery</div>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                  <span>Naye / Active Online Orders</span>
                  <ClipboardList className="w-4 h-4 text-[var(--accent-strong)]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[var(--text)] mt-2 tabular-nums">
                  {newOnlineOrders}
                </div>
                <Link to="/admin/orders?source=online" className="text-xs font-bold text-[var(--accent-strong)] hover:underline mt-1 inline-block">
                  Online Orders Kholen →
                </Link>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                  <span>Aaj Ke Kharchay</span>
                  <Receipt className="w-4 h-4 text-[var(--danger)]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[var(--text)] mt-2 tabular-nums">
                  {formatRs(expensesTotal)}
                </div>
                <Link to="/admin/expenses" className="text-xs font-bold text-[var(--muted)] hover:text-[var(--text)] mt-1 inline-block">
                  Expenses Manage Karein →
                </Link>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[var(--muted)]">
                  <span>Gross Profit</span>
                  <Banknote className="w-4 h-4 text-[var(--success)]" />
                </div>
                <div
                  className={`text-2xl sm:text-3xl font-black mt-2 tabular-nums ${
                    netProfit >= 0 ? 'text-[var(--success)]' : 'text-[var(--danger)]'
                  }`}
                >
                  {formatRs(netProfit)}
                </div>
                <div className="text-xs text-[var(--muted)] mt-1">Sale − Expenses (food cost alag)</div>
              </div>
            </div>

            {/* Top 5 Items */}
            <section className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5">
              <h2 className="text-base font-black text-[var(--text)] mb-3">Aaj Ke Top 5 Items</h2>
              {topItems.length === 0 ? (
                <EmptyState
                  title="Aaj abhi tak koi item sale nahi hua"
                  description="POS bill ya online order deliver hone par yahan top items dikhenge."
                />
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {topItems.map((item, idx) => (
                    <div key={`${item.name}-${idx}`} className="py-2.5 flex items-center justify-between gap-3 text-sm tabular-nums">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[var(--surface-2)] text-[var(--price)] text-xs font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-[var(--text)] truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-xs text-[var(--muted)]">{item.qty} sold</span>
                        <span className="font-black text-[var(--price)]">{formatRs(item.revenue)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
