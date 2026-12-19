import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Gift,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { EmptyState, ErrorState, StatusBadge } from '../../components/ui/Primitives';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import {
  groupOrdersByCustomer,
  summarizeCustomerHistory,
} from '../../lib/customerHistory';
import { buildCustomerOrderWhatsAppUrl } from '../../lib/customerPhoneWa';
import { formatPktDateTime, formatRs } from '../../lib/format';
import { isTestOrder } from '../../lib/testOrder';
import { loyaltyService } from '../../services/loyaltyService';
import { ordersService } from '../../services/ordersService';

export default function CustomerHistoryPage() {
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;
  const [search, setSearch] = useState('');
  const [includeTestOrders, setIncludeTestOrders] = useState(false);
  const [expandedPhone, setExpandedPhone] = useState<string | null>(null);

  const {
    data: ordersData,
    isLoading: ordersLoading,
    error: ordersError,
    refetch: refetchOrders,
  } = useQuery({
    queryKey: ['admin-customer-history', 'orders'],
    queryFn: () => ordersService.list({ testFilter: 'all', page: 1, pageSize: 1000 }),
    staleTime: 30_000,
  });

  const { data: loyaltyData } = useQuery({
    queryKey: ['admin-customer-history', 'loyalty'],
    queryFn: () => loyaltyService.listAccounts(),
    staleTime: 60_000,
  });

  const allOrders = ordersData?.orders ?? [];
  const loyaltyAccounts = loyaltyData?.accounts ?? [];

  const allRealGrouped = useMemo(
    () => groupOrdersByCustomer(allOrders, loyaltyAccounts, { includeTestOrders: false }),
    [allOrders, loyaltyAccounts]
  );

  const summary = useMemo(() => summarizeCustomerHistory(allRealGrouped), [allRealGrouped]);

  const customers = useMemo(
    () =>
      groupOrdersByCustomer(allOrders, loyaltyAccounts, {
        includeTestOrders,
        search,
      }),
    [allOrders, loyaltyAccounts, includeTestOrders, search]
  );

  const totalTestOrdersCount = useMemo(
    () => allOrders.filter((o) => Boolean(o.customer_phone?.trim()) && isTestOrder(o)).length,
    [allOrders]
  );

  return (
    <AdminLayout title="Customer History">
      <div className="space-y-5">
        {/* Summary KPIs (always strictly from real non-test, non-cancelled orders) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-[var(--card-shadow)]">
            <div className="text-xs font-bold text-[var(--muted)] flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[var(--accent-strong)] shrink-0" />
              <span>Kul Customers</span>
            </div>
            <div className="text-2xl font-black text-[var(--text)] mt-1 tabular-nums">
              {summary.totalCustomers}
            </div>
            <div className="text-[11px] text-[var(--muted)] mt-0.5">Asal orders se grouped</div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-[var(--card-shadow)]">
            <div className="text-xs font-bold text-[var(--muted)] flex items-center gap-1.5">
              <ShoppingBag className="w-4 h-4 text-[var(--info-text)] shrink-0" />
              <span>Repeat Customers</span>
            </div>
            <div className="text-2xl font-black text-[var(--text)] mt-1 tabular-nums">
              {summary.repeatCustomers}
            </div>
            <div className="text-[11px] text-[var(--muted)] mt-0.5">2 ya zyada asal orders</div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-[var(--card-shadow)]">
            <div className="text-xs font-bold text-[var(--muted)]">Kul Asal Kharcha</div>
            <div className="text-2xl font-black text-[var(--price)] mt-1 tabular-nums">
              {formatRs(summary.totalRealSpent)}
            </div>
            <div className="text-[11px] text-[var(--muted)] mt-0.5">Test / Cancelled shamil nahi</div>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-[var(--card-shadow)]">
            <div className="text-xs font-bold text-[var(--muted)] flex items-center gap-1.5">
              <Gift className="w-4 h-4 text-[var(--success)] shrink-0" />
              <span>Loyalty Points</span>
            </div>
            <div className="text-2xl font-black text-[var(--success-text)] mt-1 tabular-nums">
              {summary.totalLoyaltyPoints} pts
            </div>
            <div className="text-[11px] text-[var(--muted)] mt-0.5">Active customers balance</div>
          </div>
        </div>

        {/* Search + Test Toggle */}
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-[var(--card-shadow)] flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Phone number ya naam se dhoondein..."
              aria-label="Search customers by phone or name"
              className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-sm text-[var(--text)] placeholder-[var(--placeholder)] outline-none"
            />
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={includeTestOrders}
            onClick={() => setIncludeTestOrders((v) => !v)}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold border transition-colors cursor-pointer whitespace-nowrap ${
              includeTestOrders
                ? 'bg-[var(--warning-soft)] border-[var(--warning-border)] text-[var(--warning-text)]'
                : 'bg-[var(--surface-2)] border-[var(--border)] text-[var(--soft)] hover:border-[var(--accent-strong)]'
            }`}
          >
            <span>
              {includeTestOrders ? 'Test Orders Dikhaye Ja Rahe Hain' : 'Test Orders Bhi Dikhayein'}
            </span>
            {totalTestOrdersCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[11px] font-black tabular-nums">
                {totalTestOrdersCount}
              </span>
            )}
          </button>
        </div>

        <p className="text-xs text-[var(--muted)] px-1">
          Totals (kul orders aur kul kharcha) mein sirf asal orders shamil hain — test aur cancelled orders alag rakhe gaye hain.
        </p>

        {/* Customer List */}
        {ordersLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-24 rounded-2xl bg-[var(--skeleton-bg)] border border-[var(--border)] animate-pulse"
              />
            ))}
          </div>
        ) : ordersError ? (
          <ErrorState
            message={ordersError instanceof Error ? ordersError.message : 'Customer history load nahi ho saki.'}
            onRetry={() => refetchOrders()}
          />
        ) : customers.length === 0 ? (
          <EmptyState
            icon={<Users className="w-8 h-8" />}
            title={search.trim() ? 'Koi customer nahi mila' : 'Abhi koi phone wala customer record nahi hai'}
            description={
              search.trim()
                ? 'Doosra naam ya phone number likh kar search karein.'
                : 'Jab online ya phone number walay counter orders aayenge, customers yahan group ho kar dikhenge.'
            }
          />
        ) : (
          <div className="space-y-3" data-testid="admin-customers-list">
            {customers.map((customer) => {
              const isExpanded = expandedPhone === customer.phone;
              const latestOrder = customer.orders[0];
              const customerWaUrl = buildCustomerOrderWhatsAppUrl({
                phone: customer.phone,
                customerName: customer.name,
                orderNo: latestOrder?.order_no,
                total: latestOrder?.total,
                status: latestOrder?.status,
                cafeName: settings.cafe_name,
              });
              return (
                <section
                  key={customer.phone}
                  className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-[var(--card-shadow)]"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={isExpanded}
                    onClick={() => setExpandedPhone(isExpanded ? null : customer.phone)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpandedPhone(isExpanded ? null : customer.phone);
                      }
                    }}
                    className="w-full text-left p-4 sm:p-5 hover:bg-[var(--surface-2)]/40 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base sm:text-lg font-black text-[var(--text)] truncate">
                            {customer.name}
                          </h2>
                          {customer.loyaltyPoints !== null && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[var(--success-soft)] text-[var(--success-text)] border border-[var(--success-border)] tabular-nums">
                              <Gift className="w-3 h-3 shrink-0" aria-hidden="true" />
                              {customer.loyaltyPoints} pts
                            </span>
                          )}
                          {customer.testOrdersCount > 0 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--warning-soft)] text-[var(--warning-text)] border border-[var(--warning-border)] tabular-nums">
                              +{customer.testOrdersCount} test
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs text-[var(--muted)]">
                          {customerWaUrl ? (
                            <a
                              href={customerWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              data-testid="admin-customer-wa-link"
                              title="WhatsApp par direct message bhejein"
                              className="inline-flex items-center gap-1 font-mono-num font-bold text-[var(--success-text)] hover:underline"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{customer.phone}</span>
                            </a>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[var(--soft)]">
                              <Phone className="w-3.5 h-3.5 text-[var(--accent-strong)] shrink-0" aria-hidden="true" />
                              <span>{customer.phone}</span>
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            Aakhri order: {formatPktDateTime(customer.lastOrderAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-left sm:text-right tabular-nums">
                          <div className="text-xs font-bold text-[var(--muted)]">
                            {customer.ordersCount} asal order{customer.ordersCount === 1 ? '' : 's'}
                            {customer.cancelledOrdersCount > 0 ? ` · ${customer.cancelledOrdersCount} cancel` : ''}
                          </div>
                          <div className="text-lg font-black text-[var(--price)]">
                            {formatRs(customer.totalSpent)}
                          </div>
                        </div>

                        <span className="w-9 h-9 rounded-full bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center text-[var(--text)] shrink-0">
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-[var(--border)] bg-[var(--bg)]/50 p-4 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                        <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--muted)]">
                          Tamam Orders ({customer.orders.length})
                        </span>
                        {customer.loyaltyPoints !== null && (
                          <Link
                            to={`/admin/loyalty`}
                            className="text-xs font-extrabold text-[var(--accent-strong)] hover:underline"
                          >
                            Loyalty Account Dekhein →
                          </Link>
                        )}
                      </div>

                      {customer.orders.map((order) => {
                        const orderIsTest = isTestOrder(order);
                        const itemSummary = (order.items ?? [])
                          .map((it) => `${it.name_snapshot} × ${it.quantity}`)
                          .join(', ');

                        return (
                          <div
                            key={order.id}
                            className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono-num font-black text-sm text-[var(--text)]">
                                  #{order.order_no}
                                </span>
                                <StatusBadge status={order.status} />
                                <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--soft)] border border-[var(--border)]">
                                  {order.source === 'counter' ? 'Counter' : 'Online'}
                                </span>
                                {orderIsTest && (
                                  <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-[var(--warning-soft)] text-[var(--warning-text)] border border-[var(--warning-border)]">
                                    TEST
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[var(--muted)] tabular-nums">
                                {formatPktDateTime(order.created_at)}
                              </div>
                              {itemSummary && (
                                <p className="text-xs text-[var(--soft)] line-clamp-2">{itemSummary}</p>
                              )}
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 flex-wrap">
                              <span className="font-black text-base text-[var(--price)] tabular-nums">
                                {formatRs(order.total)}
                              </span>
                              {(() => {
                                const orderWaUrl = buildCustomerOrderWhatsAppUrl({
                                  phone: order.customer_phone ?? customer.phone,
                                  customerName: order.customer_name ?? customer.name,
                                  orderNo: order.order_no,
                                  total: order.total,
                                  status: order.status,
                                  cafeName: settings.cafe_name,
                                });
                                return orderWaUrl ? (
                                  <a
                                    href={orderWaUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[var(--success-soft)] border border-[var(--success-border)] text-xs font-extrabold text-[var(--success-text)] hover:opacity-90 whitespace-nowrap"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                    <span>WhatsApp</span>
                                  </a>
                                ) : null;
                              })()}
                              <Link
                                to={`/admin/orders/${order.id}`}
                                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent-strong)] text-xs font-extrabold text-[var(--text)] whitespace-nowrap"
                              >
                                <span>Detail</span>
                                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
