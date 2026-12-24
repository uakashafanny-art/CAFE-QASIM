import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  History,
  Info,
  Phone,
  Printer,
  Radio,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { CartDrawer } from '../../components/site/CartDrawer';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { ConfirmDialog, StatusBadge } from '../../components/ui/Primitives';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS, resolveDealImage, resolveMenuItemImage } from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import { resolveReorderItems } from '../../lib/customerHelpers';
import { formatPktDateTime, formatPktTimeWithSeconds, formatRs } from '../../lib/format';
import {
  clearOrderHistory,
  formatOrderTypeLabel,
  loadOrderHistory,
  migrateLegacyLastOrder,
  orderHistoryEntryToOrder,
  subscribeOrderHistory,
  updateOrderHistoryStatus,
  type OrderHistoryEntry,
} from '../../lib/orderHistory';
import {
  getBrowserNotificationPermission,
  getOrderStatusAlert,
  isActiveOrderStatus,
  requestBrowserNotificationPermission,
  sendBrowserOrderNotification,
  type OrderStatusAlert,
} from '../../lib/orderStatusAlerts';
import { getReadySupabase } from '../../lib/supabaseClient';
import { MOCK_ORDER_EVENT } from '../../services/mockStore';
import { ordersService } from '../../services/ordersService';
import type { Order, OrderStatus } from '../../types/db';

const POLL_INTERVAL_MS = 6000;
const STATUS_STEP_KEYS: OrderStatus[] = [
  'new',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
];

interface LiveBannerState extends OrderStatusAlert {
  orderNo: number;
}

export default function OrderHistoryPage() {
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { data: menuData, isLoading: menuLoading } = useMenu();
  const { data: dealsData } = useDeals();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  const [cartOpen, setCartOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [receiptEntry, setReceiptEntry] = useState<OrderHistoryEntry | null>(null);
  const [entries, setEntries] = useState<OrderHistoryEntry[]>(() => loadOrderHistory());
  const [liveBanner, setLiveBanner] = useState<LiveBannerState | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const syncingRef = useRef(false);
  const entriesRef = useRef<OrderHistoryEntry[]>(entries);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  useEffect(() => {
    document.title = 'Order History — Cafe Qasim';
  }, []);

  // Idempotent migration from legacy 'cafe_qasim_last_order_v1' (and enrich names/prices once menu loads)
  useEffect(() => {
    const updated = migrateLegacyLastOrder({
      liveItems: menuData?.items ?? [],
      liveDeals: dealsData ?? [],
    });
    setEntries(updated);
  }, [menuData?.items, dealsData]);

  // Same-tab custom event + cross-tab storage event listener so new orders & status changes appear instantly
  useEffect(() => {
    return subscribeOrderHistory(() => {
      setEntries(loadOrderHistory());
    });
  }, []);

  const announceStatusChange = useCallback(
    (orderNo: number, nextStatus: OrderStatus) => {
      const alert = getOrderStatusAlert(nextStatus, orderNo);
      if (!alert) return;
      setLiveBanner({ ...alert, orderNo });
      showToast(
        `${alert.title} — Order #${orderNo}`,
        alert.tone === 'danger' ? 'error' : alert.tone === 'info' ? 'info' : 'success'
      );
      sendBrowserOrderNotification(alert.title, alert.message);
    },
    [showToast]
  );

  const syncActiveOrders = useCallback(async () => {
    if (syncingRef.current) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    const current = loadOrderHistory();
    const candidates = current.filter(
      (e) =>
        !e.isLegacy &&
        e.orderNo !== null &&
        e.phone.trim().length > 0 &&
        isActiveOrderStatus(e.status ?? 'new')
    );
    if (candidates.length === 0) return;

    syncingRef.current = true;
    try {
      await Promise.all(
        candidates.slice(0, 8).map(async (entry) => {
          try {
            const live = await ordersService.trackOrder(entry.orderNo!, entry.phone);
            if (!live) return;
            const prevStatus = entry.status ?? 'new';
            if (live.status !== prevStatus) {
              updateOrderHistoryStatus(entry.orderNo!, live.status, {
                deliveryFee: live.delivery_fee,
                discount: live.discount,
                total: live.total,
              });
              announceStatusChange(entry.orderNo!, live.status);
            }
          } catch {
            // Silently ignore single-order network hiccups during background poll
          }
        })
      );
      setLastSyncedAt(formatPktTimeWithSeconds(new Date()));
    } finally {
      syncingRef.current = false;
    }
  }, [announceStatusChange]);

  const hasActiveOrders = useMemo(
    () =>
      entries.some(
        (e) => !e.isLegacy && e.orderNo !== null && e.phone.trim().length > 0 && isActiveOrderStatus(e.status ?? 'new')
      ),
    [entries]
  );

  // Lightweight polling (6s) + visibilitychange + mock event + cross-tab mock DB storage sync
  useEffect(() => {
    if (!hasActiveOrders) return;

    void syncActiveOrders();

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncActiveOrders();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        setEntries(loadOrderHistory());
        void syncActiveOrders();
      }
    };

    const handleMockOrderUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<Order>).detail;
      if (detail && typeof detail.order_no === 'number') {
        const res = updateOrderHistoryStatus(detail.order_no, detail.status, {
          deliveryFee: detail.delivery_fee,
          discount: detail.discount,
          total: detail.total,
        });
        if (res.changed) {
          announceStatusChange(detail.order_no, detail.status);
        }
      } else {
        void syncActiveOrders();
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'cafe_qasim_mock_db_v1') {
        void syncActiveOrders();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener(MOCK_ORDER_EVENT, handleMockOrderUpdate);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener(MOCK_ORDER_EVENT, handleMockOrderUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, [hasActiveOrders, syncActiveOrders, announceStatusChange]);

  // Supabase Realtime subscription (UPDATE on orders) when live backend is configured
  useEffect(() => {
    if (!hasActiveOrders) return;
    let active = true;
    let cleanup: (() => void) | null = null;

    void getReadySupabase().then((client) => {
      if (!active || !client) return;
      try {
        const channel = client
          .channel('customer-order-history-live')
          .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'orders' },
            (payload) => {
              const row = payload.new as Partial<Order> | null;
              if (!row || typeof row.order_no !== 'number' || !row.status) return;
              const match = entriesRef.current.find((e) => e.orderNo === row.order_no);
              if (!match) return;
              const res = updateOrderHistoryStatus(row.order_no, row.status, {
                deliveryFee: typeof row.delivery_fee === 'number' ? row.delivery_fee : undefined,
                discount: typeof row.discount === 'number' ? row.discount : undefined,
                total: typeof row.total === 'number' ? row.total : undefined,
              });
              if (res.changed) {
                announceStatusChange(row.order_no, row.status);
                setLastSyncedAt(formatPktTimeWithSeconds(new Date()));
              }
            }
          )
          .subscribe();

        cleanup = () => {
          void client.removeChannel(channel);
        };
      } catch {
        // Fallback polling stays active
      }
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [hasActiveOrders, announceStatusChange]);

  const handleEnableNotifications = async () => {
    const next = await requestBrowserNotificationPermission();
    setNotifPerm(next);
    if (next === 'granted') {
      showToast('Live order alerts on ho gaye hain!', 'success');
    } else if (next === 'denied') {
      showToast('Browser notification block hai — page banner alerts phir bhi milte rahenge.', 'info');
    }
  };

  const handleReorder = (entry: OrderHistoryEntry) => {
    const liveItems = menuData?.items ?? [];
    const liveDeals = dealsData ?? [];

    if (liveItems.length === 0 && menuLoading) {
      showToast('Menu load ho raha hai — ek lamha intezar karein.', 'info');
      return;
    }

    const { toAdd, skippedCount } = resolveReorderItems(
      entry.items.map((it) => ({ type: it.type, id: it.id, qty: it.qty })),
      liveItems,
      liveDeals,
      resolveMenuItemImage,
      resolveDealImage
    );

    if (toAdd.length === 0) {
      showToast('Is order ke items abhi khatam ya unavailable hain.', 'error');
      return;
    }

    for (const p of toAdd) {
      addItem(
        {
          type: p.type,
          id: p.id,
          name: p.name,
          rate: p.rate,
          image_url: p.image_url,
        },
        p.qty
      );
    }

    if (skippedCount > 0) {
      showToast(
        `${toAdd.length} item(s) cart mein add hue (${skippedCount} khatam hone par skip).`,
        'info'
      );
    } else {
      showToast(
        entry.orderNo
          ? `Order #${entry.orderNo} cart mein dobara add ho gaya!`
          : 'Pichla order cart mein dobara add ho gaya!',
        'success'
      );
    }
    setCartOpen(true);
  };

  const handleClearHistory = () => {
    clearOrderHistory();
    setEntries([]);
    setClearOpen(false);
    setLiveBanner(null);
    showToast('Order history saaf kar di gayi.', 'info');
  };

  const receiptOrder = useMemo(
    () => (receiptEntry ? orderHistoryEntryToOrder(receiptEntry) : null),
    [receiptEntry]
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-12 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} />

      <main className="max-w-[820px] mx-auto px-4 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Link
            to="/menu"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Menu par Wapas Jayein
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            {hasActiveOrders && notifPerm === 'default' && (
              <button
                type="button"
                onClick={() => void handleEnableNotifications()}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] text-xs font-extrabold hover:opacity-90 cursor-pointer transition-colors"
              >
                <Bell className="w-3.5 h-3.5 text-[var(--accent-strong)] shrink-0" aria-hidden="true" />
                <span>Alerts On Karein</span>
              </button>
            )}

            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => setClearOpen(true)}
                data-testid="clear-order-history-btn"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger-text)] text-xs sm:text-sm font-extrabold hover:opacity-90 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>History Saaf Karein</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--surface-2)] border border-[var(--accent)]/30 flex items-center justify-center shrink-0 mt-0.5">
            <History className="w-5 h-5 text-[var(--accent-strong)]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
              Order <span className="text-[var(--accent-light)]">History</span>
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1">
              Is phone / browser se kiye gaye aap ke pichlay orders yahan live update hote rehte hain.
            </p>
          </div>
        </div>

        {/* Live Status Alert Banner (Instant admin confirm/update notification) */}
        {liveBanner && (
          <div
            role="status"
            aria-live="polite"
            data-testid="order-live-alert-banner"
            className={`mt-4 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-[var(--card-shadow)] animate-sheet-up ${
              liveBanner.tone === 'danger'
                ? 'bg-[var(--danger-soft)] border-[var(--danger-border)] text-[var(--danger-text)]'
                : liveBanner.tone === 'info'
                  ? 'bg-[var(--info-soft)] border-[var(--info-border)] text-[var(--info-text)]'
                  : 'bg-[var(--success-soft)] border-[var(--success-border)] text-[var(--success-text)]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {liveBanner.tone === 'danger' ? (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : liveBanner.tone === 'info' ? (
                <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div className="text-sm font-black">{liveBanner.title}</div>
                <div className="text-xs opacity-90 mt-0.5">{liveBanner.message}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveBanner(null)}
              aria-label="Alert band karein"
              className="p-1 rounded-lg hover:bg-black/10 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active Live Polling Indicator */}
        {hasActiveOrders && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 bg-[var(--success-soft)] border border-[var(--success-border)] rounded-xl px-3.5 py-2 text-xs font-bold text-[var(--success-text)]">
            <span className="inline-flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-[var(--success)] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--success)]" />
              </span>
              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Live status sync active (baghair refresh ke update)</span>
            </span>
            {lastSyncedAt && <span className="opacity-80 tabular-nums">{lastSyncedAt}</span>}
          </div>
        )}

        {entries.length === 0 ? (
          <div
            className="mt-6 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-8 text-center"
            data-testid="order-history-empty"
          >
            <ShoppingBag className="w-10 h-10 text-[var(--muted)] mx-auto mb-3 opacity-80" aria-hidden="true" />
            <p className="text-lg font-extrabold text-[var(--text)]">Abhi koi order history nahi hai</p>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-sm mx-auto">
              Jab aap Cafe Qasim se order place karenge, woh automatically yahan save ho jayega — taake track ya dobara order karna aasan ho.
            </p>
            <Link
              to="/menu"
              className="min-h-[44px] inline-flex items-center justify-center mt-5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-6 py-3 rounded-full transition-colors"
            >
              Menu Dekhein
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-4" data-testid="order-history-list">
            {entries.map((entry) => {
              const hasTrack = Boolean(entry.orderNo && entry.phone);
              const trackUrl = hasTrack
                ? `/track?orderNo=${encodeURIComponent(String(entry.orderNo))}&phone=${encodeURIComponent(
                    entry.phone
                  )}`
                : '/track';
              const entryStatus: OrderStatus = entry.status ?? 'new';
              const progressIdx = STATUS_STEP_KEYS.indexOf(
                entryStatus === 'completed' ? 'delivered' : entryStatus
              );
              const showProgress = !entry.isLegacy && entryStatus !== 'cancelled' && progressIdx >= 0;

              return (
                <article
                  key={entry.id}
                  data-testid="order-history-card"
                  data-order-no={entry.orderNo ?? ''}
                  className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border)]">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-black text-[var(--text)] font-mono-num">
                          {entry.orderNo ? `Order #${entry.orderNo}` : 'Pichla Order'}
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[var(--surface-2)] text-[var(--nav-text)] border border-[var(--accent)]/30">
                          {formatOrderTypeLabel(entry.orderType)}
                        </span>
                        {!entry.isLegacy && <StatusBadge status={entryStatus} />}
                        {entry.isLegacy && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--info-soft)] text-[var(--info-text)] border border-[var(--info-border)]">
                            Saved
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-[var(--muted)]">
                        {!entry.isLegacy && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{formatPktDateTime(entry.createdAt)}</span>
                          </span>
                        )}
                        {entry.phone && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{entry.phone}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="block text-[11px] font-bold text-[var(--muted)] uppercase">Total</span>
                      <span className="text-lg sm:text-xl font-black text-[var(--price)] tabular-nums whitespace-nowrap">
                        {entry.total > 0 ? formatRs(entry.total) : '—'}
                      </span>
                    </div>
                  </div>

                  {/* Compact live progress timeline bar */}
                  {showProgress && (
                    <div className="space-y-1" aria-label={`Order progress: ${entryStatus}`}>
                      <div className="grid grid-cols-5 gap-1">
                        {STATUS_STEP_KEYS.map((stepKey, idx) => (
                          <div
                            key={stepKey}
                            className={`h-1.5 rounded-full transition-colors ${
                              idx <= progressIdx ? 'bg-[var(--success)]' : 'bg-[var(--surface-2)]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <ul className="space-y-1.5 text-sm">
                    {entry.items.map((it, idx) => (
                      <li
                        key={`${entry.id}-${it.type}-${it.id}-${idx}`}
                        className="flex items-center justify-between gap-3 text-[var(--soft)]"
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-bold text-[var(--text)]">{it.name}</span>{' '}
                          <span className="text-[var(--muted)] tabular-nums">× {it.qty}</span>
                        </span>
                        <span className="font-bold text-[var(--text)] shrink-0 tabular-nums">
                          {it.rate > 0 ? formatRs(it.rate * it.qty) : '—'}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-dashed border-[var(--dashed-border)] flex flex-col sm:flex-row sm:flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setReceiptEntry(entry)}
                      data-testid="history-receipt-print-btn"
                      className="sm:flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] font-extrabold text-sm hover:border-[var(--accent-strong)] cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Printer className="w-4 h-4 text-[var(--accent-strong)] shrink-0" aria-hidden="true" />
                      <span>Receipt Print Karein</span>
                    </button>

                    {hasTrack && (
                      <Link
                        to={trackUrl}
                        className="sm:flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--surface-2)] border border-[var(--accent)]/40 text-[var(--price)] font-extrabold text-sm hover:opacity-90 transition-colors whitespace-nowrap"
                      >
                        <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Track Karein</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => handleReorder(entry)}
                      className="sm:flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Dobara Order Karein</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <ReceiptModal
        order={receiptOrder}
        settings={settings}
        mode="customer"
        title={receiptEntry?.orderNo ? `Order #${receiptEntry.orderNo} Receipt` : 'Order Receipt'}
        onClose={() => setReceiptEntry(null)}
      />

      <ConfirmDialog
        open={clearOpen}
        title="Order History Saaf Karein?"
        message="Kya aap waqai is device se apni tamam pichli order history hatana chahte hain? Is se aap ke live orders par koi asar nahi padega."
        confirmLabel="Haan, Saaf Karein"
        cancelLabel="Cancel"
        variant="danger"
        holdToConfirm
        onConfirm={handleClearHistory}
        onCancel={() => setClearOpen(false)}
      />

      <SiteFooter settings={settings} />
      <FloatingCartButton onOpenCart={() => setCartOpen(true)} />
      <MobileBottomNav />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
