import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ChevronLeft, ChevronRight, MessageCircle, Printer, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { EmptyState, ErrorState, StatusBadge } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePrinter } from '../../context/PrinterContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { getNextOnlineStatus } from '../../lib/calculations';
import { formatPktDateTime, formatRs, getPktToday } from '../../lib/format';
import { formatCustomerWaDigits } from '../../lib/customerPhoneWa';
import { renderReceiptPngBlob } from '../../lib/waiterReceipt';
import { supabase } from '../../lib/supabaseClient';
import { isTestOrder } from '../../lib/testOrder';
import { ordersService } from '../../services/ordersService';
import type { Order, OrderSource, OrderStatus } from '../../types/db';

const STATUS_NEXT_LABELS: Partial<Record<OrderStatus, string>> = {
  preparing: 'Start Preparing',
  ready: 'Mark Ready',
  out_for_delivery: 'Send Delivery',
  delivered: 'Mark Delivered',
};

export default function OrdersPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { printOrder } = usePrinter();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;
  const queryClient = useQueryClient();

  const [source, setSource] = useState<OrderSource | 'all'>(
    (searchParams.get('source') as OrderSource | 'all') || 'all'
  );
  const [status, setStatus] = useState<OrderStatus | 'all'>(
    (searchParams.get('status') as OrderStatus | 'all') || 'all'
  );
  const [dateFilter, setDateFilter] = useState<string>(getPktToday());
  const [allDates, setAllDates] = useState(true);
  const [testFilter, setTestFilter] = useState<'real' | 'test' | 'all'>('real');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [sendingReceiptOrderId, setSendingReceiptOrderId] = useState<string | null>(null);

  useEffect(() => {
    const s = searchParams.get('source');
    const st = searchParams.get('status');
    if (s === 'online' || s === 'counter' || s === 'all') setSource(s);
    if (st) setStatus(st as OrderStatus | 'all');
  }, [searchParams]);

  const pageSize = 25;
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['orders', source, status, testFilter, allDates ? 'all' : dateFilter, search, page],
    queryFn: () =>
      ordersService.list({
        source,
        status,
        testFilter,
        dateFrom: allDates ? undefined : dateFilter,
        dateTo: allDates ? undefined : dateFilter,
        search,
        page,
        pageSize,
      }),
    refetchInterval: 20000,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ orderId, nextStatus }: { orderId: string; nextStatus: OrderStatus }) => {
      await ordersService.updateStatus(
        orderId,
        nextStatus,
        undefined,
        user ? { id: user.id, full_name: user.full_name } : undefined
      );
    },
    onSuccess: async (_data, vars) => {
      // Optimistically update status in the list while preserving delivery_fee & total
      queryClient.setQueriesData<{ orders: Order[]; totalCount: number }>(
        { queryKey: ['orders'] },
        (old) =>
          old
            ? {
                ...old,
                orders: old.orders.map((o) =>
                  o.id === vars.orderId ? { ...o, status: vars.nextStatus } : o
                ),
              }
            : old
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['order-detail', vars.orderId] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-today'] }),
        queryClient.invalidateQueries({ queryKey: ['reports'] }),
      ]);
      showToast('Order status update ho gaya', 'success');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Status update fail ho gaya', 'error');
    },
  });

  const handleBillSend = async (order: Order) => {
    const digits = formatCustomerWaDigits(order.customer_phone);
    if (!digits) {
      showToast('Customer ka valid WhatsApp number maujood nahi.', 'error');
      return;
    }
    if (!supabase) {
      showToast('WhatsApp receipt bhejne ke liye Supabase connection zaroori hai.', 'error');
      return;
    }

    const chatWindow = window.open('about:blank', '_blank');
    if (!chatWindow) {
      showToast('Browser ne new tab block kar diya. Pop-ups allow karke dobara koshish karein.', 'error');
      return;
    }
    chatWindow.opener = null;
    setSendingReceiptOrderId(order.id);
    try {
      const png = await renderReceiptPngBlob(order, settings);
      const filePath = `receipts/${order.id}.png`;
      const { error: uploadError } = await supabase.storage
        .from('order-receipts')
        .upload(filePath, png, {
          contentType: 'image/png',
          cacheControl: '3600',
          upsert: true,
        });
      if (uploadError) throw uploadError;

      const { data: signedData, error: signedError } = await supabase.storage
        .from('order-receipts')
        .createSignedUrl(filePath, 60 * 60 * 24 * 7);
      if (signedError) throw signedError;
      if (!signedData?.signedUrl) throw new Error('Receipt image ka secure link nahi bana.');

      const shareUrl = new URL('/share/receipt', window.location.origin);
      shareUrl.searchParams.set('image', signedData.signedUrl);
      // Only the OG receipt URL is prefilled; no greeting or extra message is added.
      chatWindow.location.href = `https://wa.me/${digits}?text=${encodeURIComponent(shareUrl.toString())}`;
    } catch (err) {
      chatWindow.close();
      showToast(err instanceof Error ? err.message : 'Receipt WhatsApp link nahi bana.', 'error');
    } finally {
      setSendingReceiptOrderId(null);
    }
  };

  const orders = data?.orders ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const handlePrint = async (order: Order) => {
    const res = await printOrder(order, settings);
    if (res.method === 'bluetooth') {
      showToast(`Order #${order.order_no} print ho gaya`, 'success');
    } else {
      setReceiptOrder(order);
    }
  };

  return (
    <AdminLayout title="Orders — Counter & Online">
      <div className="space-y-4">
        {/* Filters */}
        <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 space-y-3">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Order #, phone, naam..."
                aria-label="Search orders"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--placeholder)] text-sm outline-none focus:border-[var(--accent-strong)]"
              />
            </div>

            <select
              value={source}
              onChange={(e) => {
                setSource(e.target.value as OrderSource | 'all');
                setPage(1);
              }}
              aria-label="Filter by order source"
              className="px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none"
            >
              <option value="all">Source: Sab (Counter + Online)</option>
              <option value="online">Sirf Online</option>
              <option value="counter">Sirf Counter (POS)</option>
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as OrderStatus | 'all');
                setPage(1);
              }}
              aria-label="Filter by order status"
              className="px-3 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none"
            >
              <option value="all">Status: Sab</option>
              <option value="new">New</option>
              <option value="preparing">Preparing</option>
              <option value="ready">Ready</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="completed">Completed (Counter)</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <div className="flex items-center gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[var(--soft)] cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={allDates}
                  onChange={(e) => {
                    setAllDates(e.target.checked);
                    setPage(1);
                  }}
                  className="accent-[#f97316] w-4 h-4"
                />
                Sab Dates
              </label>
              {!allDates && (
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => {
                    setDateFilter(e.target.value);
                    setPage(1);
                  }}
                  aria-label="Filter date"
                  className="flex-1 px-2.5 py-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-xs font-bold outline-none"
                />
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter real vs test orders">
              {(
                [
                  ['real', 'Asal Orders'],
                  ['test', 'Sirf Test Orders'],
                  ['all', 'Sab (Real + Test)'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTestFilter(key);
                    setPage(1);
                  }}
                  className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-extrabold border cursor-pointer transition-colors ${
                    testFilter === key
                      ? 'bg-[var(--accent-strong)] text-white border-[var(--accent-strong)]'
                      : 'bg-[var(--surface-2)] text-[var(--soft)] border-[var(--border)] hover:opacity-90'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-bold text-[var(--muted)]">
              Test orders dashboard aur sales reports se alag rehte hain.
            </span>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 bg-[var(--skeleton-bg)] rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            message={error instanceof Error ? error.message : 'Orders load nahi ho sake.'}
            onRetry={() => refetch()}
          />
        ) : orders.length === 0 ? (
          <EmptyState title="Koi order nahi mila" description="Filters badal kar dobara dekhein." />
        ) : (
          <>
            <div className="space-y-3">
              {orders.map((ord) => {
                const nextSt = ord.source === 'online' ? getNextOnlineStatus(ord.status) : null;
                const isNewHighlight = ord.source === 'online' && ord.status === 'new';

                return (
                  <div
                    key={ord.id}
                    className={`bg-[var(--surface)] border shadow-[var(--card-shadow)] rounded-2xl p-4 transition-colors ${
                      isNewHighlight ? 'border-[var(--accent-strong)]' : 'border-[var(--border)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <Link
                            to={`/admin/orders/${ord.id}`}
                            className="text-lg font-black text-[var(--text)] hover:text-[var(--accent-strong)] font-mono-num"
                          >
                            #{ord.order_no}
                          </Link>
                          <span className="text-xs font-bold uppercase text-[var(--muted)]">
                            {ord.source === 'counter' ? 'Counter POS' : 'Online COD'}
                          </span>
                          <StatusBadge status={ord.status} />
                          {isTestOrder(ord) && (
                            <span className="text-[10.5px] font-black uppercase tracking-wide bg-[var(--warning-soft)] text-[var(--warning-text)] border border-[var(--warning-border)] px-2.5 py-0.5 rounded-full">
                              TEST
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--muted)] mt-1">
                          {formatPktDateTime(ord.created_at)}
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        <div className="text-lg font-black text-[var(--price)]">{formatRs(ord.total)}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {(ord.items ?? []).reduce((s, i) => s + i.quantity, 0)} items
                        </div>
                      </div>
                    </div>

                    {(ord.source === 'online' || Boolean(ord.customer_phone || ord.customer_name)) && (
                      <div className="mt-3 pt-3 border-t border-[var(--border)] text-xs sm:text-sm text-[var(--soft)] space-y-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          {ord.customer_name && (
                            <span className="font-bold text-[var(--text)]">{ord.customer_name}</span>
                          )}
                          {ord.customer_phone && (
                            <span className="font-bold text-[var(--soft)]">{ord.customer_phone}</span>
                          )}
                        </div>
                        {ord.customer_address && (
                          <div className="text-xs text-[var(--muted)]">{ord.customer_address}</div>
                        )}
                      </div>
                    )}

                    <div className="mt-3 pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2">
                        {nextSt && (
                          <button
                            type="button"
                            disabled={statusMutation.isPending}
                            onClick={() => statusMutation.mutate({ orderId: ord.id, nextStatus: nextSt })}
                            className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs px-3.5 py-2 rounded-full cursor-pointer disabled:opacity-50"
                          >
                            <span>{STATUS_NEXT_LABELS[nextSt] ?? nextSt}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePrint(ord)}
                          className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-xs px-3.5 py-2 rounded-full cursor-pointer hover:opacity-90"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Print</span>
                        </button>
                        {ord.source === 'online' && ord.status !== 'new' && ord.status !== 'cancelled' && ord.customer_phone && (
                          <button
                            type="button"
                            onClick={() => void handleBillSend(ord)}
                            disabled={sendingReceiptOrderId === ord.id}
                            className="inline-flex items-center gap-1.5 bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] font-black text-xs px-3.5 py-2 rounded-full cursor-pointer hover:opacity-90 disabled:opacity-50"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>{sendingReceiptOrderId === ord.id ? 'Preparing...' : 'Bill Send'}</span>
                          </button>
                        )}
                      </div>

                      <Link
                        to={`/admin/orders/${ord.id}`}
                        className="text-xs font-bold text-[var(--accent-strong)] hover:underline px-2 py-1"
                      >
                        Detail Dekhein →
                      </Link>
                    </div>

                  </div>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-[var(--muted)] tabular-nums">
                  Page {page} of {totalPages} ({totalCount} orders)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] disabled:opacity-40 cursor-pointer"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="p-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] disabled:opacity-40 cursor-pointer"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <ReceiptModal
        order={receiptOrder}
        settings={settings}
        title={receiptOrder ? `Order #${receiptOrder.order_no} Receipt` : undefined}
        onClose={() => setReceiptOrder(null)}
      />
    </AdminLayout>
  );
}
