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
import { AiBusinessAdvisorPanel } from '../../components/admin/AiBusinessAdvisorPanel';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { formatRs } from '../../lib/format';
import { reportsService } from '../../services/reportsService';

export default function DashboardPage() {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['dashboard-today', user?.id, user?.role],
    queryFn: () => reportsService.dashboardToday(user ? { id: user.id, role: user.role } : undefined),
    enabled: Boolean(user),
  });

  return (
    <AdminLayout title="Dashboard — Aaj Ka Hisaab">
      <div className="space-y-6">
        {/* Quick Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[#a7d8cb]">
            {isOwner
              ? 'Counter sale, online sale, kharchay aur top items ka mukammal summary.'
              : 'Aaj ka aap ka counter sale aur naye online orders.'}
          </p>
          <div className="flex gap-2.5">
            <Link
              to="/admin/pos"
              className="inline-flex items-center gap-2 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-sm px-4 py-2.5 rounded-full"
            >
              <Calculator className="w-4 h-4" />
              <span>Counter POS Kholen</span>
            </Link>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-2 bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold text-sm px-4 py-2.5 rounded-full"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Orders Dekhein</span>
            </Link>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="h-28 bg-[#08302a] rounded-2xl animate-pulse border border-[#0e5a4d]" />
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
              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#a7d8cb]">
                  <span>Aaj Ki Total Sale</span>
                  <TrendingUp className="w-4 h-4 text-[#fb923c]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-[#fb923c] mt-2 tabular-nums">
                  {formatRs(data.total_sales)}
                </div>
                <div className="text-xs text-[#a7d8cb] mt-1 tabular-nums">{data.orders_count} orders</div>
              </div>

              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#a7d8cb]">
                  <span>Counter Sale</span>
                  <Calculator className="w-4 h-4 text-[#22c55e]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-white mt-2 tabular-nums">
                  {formatRs(data.counter_sales)}
                </div>
                <div className="text-xs text-[#a7d8cb] mt-1">
                  {isOwner ? 'Counter POS bills' : 'Aap ke counter bills'}
                </div>
              </div>

              {isOwner && (
                <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                  <div className="flex items-center justify-between text-xs font-bold text-[#a7d8cb]">
                    <span>Online Sale (Delivered)</span>
                    <ShoppingBag className="w-4 h-4 text-[#38bdf8]" />
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-white mt-2 tabular-nums">
                    {formatRs(data.online_sales)}
                  </div>
                  <div className="text-xs text-[#a7d8cb] mt-1">Cash on Delivery</div>
                </div>
              )}

              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#a7d8cb]">
                  <span>Naye / Active Online Orders</span>
                  <ClipboardList className="w-4 h-4 text-[#fb923c]" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-white mt-2 tabular-nums">
                  {data.new_online_orders}
                </div>
                <Link to="/admin/orders?source=online" className="text-xs font-bold text-[#fb923c] hover:underline mt-1 inline-block">
                  Online Orders Kholen →
                </Link>
              </div>

              {isOwner && (
                <>
                  <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                    <div className="flex items-center justify-between text-xs font-bold text-[#a7d8cb]">
                      <span>Aaj Ke Kharchay</span>
                      <Receipt className="w-4 h-4 text-[#ef4444]" />
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-white mt-2 tabular-nums">
                      {formatRs(data.expenses_total)}
                    </div>
                    <Link to="/admin/expenses" className="text-xs font-bold text-[#a7d8cb] hover:text-white mt-1 inline-block">
                      Expenses Manage Karein →
                    </Link>
                  </div>

                  <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4">
                    <div className="flex items-center justify-between text-xs font-bold text-[#a7d8cb]">
                      <span>Net Profit</span>
                      <Banknote className="w-4 h-4 text-[#22c55e]" />
                    </div>
                    <div
                      className={`text-2xl sm:text-3xl font-black mt-2 tabular-nums ${
                        data.net_profit >= 0 ? 'text-[#22c55e]' : 'text-[#ef4444]'
                      }`}
                    >
                      {formatRs(data.net_profit)}
                    </div>
                    <div className="text-xs text-[#a7d8cb] mt-1">Total Sale − Kharchay</div>
                  </div>
                </>
              )}
            </div>

            {/* Top 5 Items */}
            <section className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5">
              <h2 className="text-base font-black text-white mb-3">Aaj Ke Top 5 Items</h2>
              {data.top_items.length === 0 ? (
                <EmptyState
                  title="Aaj abhi tak koi item sale nahi hua"
                  description="POS bill ya online order deliver hone par yahan top items dikhenge."
                />
              ) : (
                <div className="divide-y divide-[#0e5a4d]">
                  {data.top_items.map((item, idx) => (
                    <div key={item.name} className="py-2.5 flex items-center justify-between gap-3 text-sm tabular-nums">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#0b453c] text-[#fb923c] text-xs font-black flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-bold text-white truncate">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="text-xs text-[#a7d8cb]">{item.qty} sold</span>
                        <span className="font-black text-[#fb923c]">{formatRs(item.revenue)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {isOwner && (
              <AiBusinessAdvisorPanel
                metrics={{
                  date: 'Today (PKT)',
                  counter_sales: data.counter_sales,
                  online_sales: data.online_sales,
                  total_sales: data.total_sales,
                  expenses_total: data.expenses_total,
                  net_profit: data.net_profit,
                  orders_count: data.orders_count,
                  new_online_orders: data.new_online_orders,
                  top_items: data.top_items,
                }}
              />
            )}
          </>
        ) : null}
      </div>
    </AdminLayout>
  );
}
