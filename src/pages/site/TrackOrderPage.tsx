import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock,
  Info,
  Phone,
  Radio,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { TopBar } from '../../components/site/TopBar';
import { CartDrawer } from '../../components/site/CartDrawer';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { StatusBadge } from '../../components/ui/Primitives';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { formatPktDateTime, formatPktTimeWithSeconds, formatRs } from '../../lib/format';
import { updateOrderHistoryStatus } from '../../lib/orderHistory';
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
import type { Order, OrderStatus, TrackOrderResponse } from '../../types/db';

const TRACK_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'new', label: 'Order Mil Gaya — Cafe Confirm Karega' },
  { key: 'preparing', label: 'Confirmed — Kitchen Mein Tayyar Ho Raha Hai' },
  { key: 'ready', label: 'Order Tayyar Hai' },
  { key: 'out_for_delivery', label: 'Rider Nikal Chuka Hai' },
  { key: 'delivered', label: 'Order Pahunch Gaya' },
];

const POLL_INTERVAL_MS = 6000;

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  const [cartOpen, setCartOpen] = useState(false);
  const [orderNo, setOrderNo] = useState(searchParams.get('orderNo') ?? '');
  const [phone, setPhone] = useState(searchParams.get('phone') ?? '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackOrderResponse | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [statusChangedFlash, setStatusChangedFlash] = useState(false);
  const [liveAlert, setLiveAlert] = useState<OrderStatusAlert | null>(null);
  const [notifPerm, setNotifPerm] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const lastTrackedRef = useRef<{ ord: string; ph: string } | null>(null);

  useEffect(() => {
    document.title = 'Order Track Karein — Cafe Qasim';
  }, []);

  const triggerStatusAlert = useCallback(
    (status: OrderStatus, trackedOrderNo: number | null) => {
      const alert = getOrderStatusAlert(status, trackedOrderNo);
      if (!alert) return;
      setLiveAlert(alert);
      setStatusChangedFlash(true);
      window.setTimeout(() => setStatusChangedFlash(false), 2200);
      showToast(
        alert.title,
        alert.tone === 'danger' ? 'error' : alert.tone === 'info' ? 'info' : 'success'
      );
      sendBrowserOrderNotification(alert.title, alert.message);
    },
    [showToast]
  );

  const runLookup = useCallback(
    async (ord: string, ph: string, silent = false) => {
      const cleanedOrd = ord.replace(/[^0-9]/g, '');
      const num = Number(cleanedOrd);
      if (!cleanedOrd || !num || !ph.trim()) {
        if (!silent) setError('Sahi order number aur mobile number dono likhein (maslan 1003).');
        return;
      }
      if (!silent) {
        setLoading(true);
        setError(null);
        setNotFound(false);
      }
      try {
        const data = await ordersService.trackOrder(num, ph.trim());
        if (!data) {
          if (!silent) {
            setResult(null);
            setLiveAlert(null);
            setNotFound(true);
            lastTrackedRef.current = null;
          }
        } else {
          setResult((prev) => {
            if (prev && prev.status !== data.status) {
              triggerStatusAlert(data.status, data.order_no ?? num);
            }
            return data;
          });
          updateOrderHistoryStatus(data.order_no ?? num, data.status, {
            deliveryFee: data.delivery_fee,
            discount: data.discount,
            total: data.total,
          });
          lastTrackedRef.current = { ord: cleanedOrd, ph: ph.trim() };
          setLastUpdated(formatPktTimeWithSeconds(new Date()));
        }
      } catch (err) {
        if (!silent) {
          setError(err instanceof Error ? err.message : 'Order check karne mein masla aaya.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [triggerStatusAlert]
  );

  useEffect(() => {
    const qOrd = searchParams.get('orderNo');
    const qPh = searchParams.get('phone');
    if (qOrd && qPh) {
      const cleaned = qOrd.replace(/[^0-9]/g, '');
      setOrderNo(cleaned || qOrd);
      setPhone(qPh);
      void runLookup(qOrd, qPh);
    }
  }, [searchParams, runLookup]);

  const isFinalStatus = result ? !isActiveOrderStatus(result.status) : false;

  // Live auto-refresh every 6 seconds while page is visible and order is active + mock/storage listeners
  useEffect(() => {
    if (!result || isFinalStatus || !lastTrackedRef.current) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const cur = lastTrackedRef.current;
      if (cur) void runLookup(cur.ord, cur.ph, true);
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        const cur = lastTrackedRef.current;
        if (cur) void runLookup(cur.ord, cur.ph, true);
      }
    };

    const handleMockOrderUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<Order>).detail;
      const cur = lastTrackedRef.current;
      if (!cur) return;
      if (!detail || String(detail.order_no) === cur.ord) {
        if (detail?.status) {
          setResult((prev) => {
            if (prev && prev.status !== detail.status) {
              triggerStatusAlert(detail.status, detail.order_no);
            }
            return prev ? { ...prev, status: detail.status } : prev;
          });
          updateOrderHistoryStatus(detail.order_no, detail.status);
          setLastUpdated(formatPktTimeWithSeconds(new Date()));
        } else {
          void runLookup(cur.ord, cur.ph, true);
        }
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'cafe_qasim_mock_db_v1') {
        const cur = lastTrackedRef.current;
        if (cur) void runLookup(cur.ord, cur.ph, true);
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
  }, [result, isFinalStatus, runLookup]);

  // Supabase Realtime UPDATE subscription for instant admin confirms on live site
  useEffect(() => {
    if (!result || isFinalStatus || !lastTrackedRef.current) return;
    const trackedOrd = Number(lastTrackedRef.current.ord);
    if (!trackedOrd) return;

    let active = true;
    let cleanup: (() => void) | null = null;

    void getReadySupabase().then((client) => {
      if (!active || !client) return;
      try {
        const channel = client
          .channel(`track-order-live-${trackedOrd}`)
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'orders',
              filter: `order_no=eq.${trackedOrd}`,
            },
            () => {
              const cur = lastTrackedRef.current;
              if (cur) void runLookup(cur.ord, cur.ph, true);
            }
          )
          .subscribe();

        cleanup = () => {
          void client.removeChannel(channel);
        };
      } catch {
        // Polling fallback remains active
      }
    });

    return () => {
      active = false;
      cleanup?.();
    };
  }, [result, isFinalStatus, runLookup]);

  const handleEnableNotifications = async () => {
    const next = await requestBrowserNotificationPermission();
    setNotifPerm(next);
    if (next === 'granted') {
      showToast('Order status notifications on ho gayin!', 'success');
    } else if (next === 'denied') {
      showToast('Notification permission block hai — in-page banner alert phir bhi aayega.', 'info');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLiveAlert(null);
    void runLookup(orderNo, phone);
  };

  const currentIdx = result ? TRACK_STEPS.findIndex((s) => s.key === result.status) : -1;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-12 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} />

      <main className="max-w-[680px] mx-auto px-4 pt-6">
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu par Wapas Jayein
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
          Order <span className="text-[var(--accent-light)]">Track Karein</span>
        </h1>
        <p className="text-[var(--muted)] text-sm mt-1">
          Apna order number aur mobile number daal kar taza status dekhein.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-5 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="track-order-no" className="block text-sm font-bold text-[var(--soft)] mb-1.5">
                Order Number
              </label>
              <input
                id="track-order-no"
                type="text"
                inputMode="numeric"
                value={orderNo}
                onChange={(e) => setOrderNo(e.target.value)}
                placeholder="Maslan: 1003 ya #1003"
                className="w-full px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="track-phone" className="block text-sm font-bold text-[var(--soft)] mb-1.5">
                Mobile Number
              </label>
              <input
                id="track-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03xx xxxxxxx"
                className="w-full px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none tabular-nums"
              />
            </div>
          </div>

          {error && <p className="text-xs font-bold text-[var(--danger-text)]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black py-3.5 rounded-[14px] text-sm cursor-pointer"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            {loading ? 'Check Ho Raha Hai...' : 'Status Check Karein'}
          </button>
        </form>

        {notFound && (
          <div className="mt-5 bg-[var(--surface)] border border-[var(--danger-border)] shadow-[var(--card-shadow)] rounded-2xl p-6 text-center">
            <p className="font-bold text-[var(--text)]">Order nahi mila</p>
            <p className="text-sm text-[var(--muted)] mt-1">
              Order number aur phone number dobara check karein.
            </p>
          </div>
        )}

        {liveAlert && (
          <div
            role="status"
            aria-live="polite"
            data-testid="track-live-alert-banner"
            className={`mt-5 flex items-start justify-between gap-3 rounded-2xl border px-4 py-3.5 shadow-[var(--card-shadow)] animate-sheet-up ${
              liveAlert.tone === 'danger'
                ? 'bg-[var(--danger-soft)] border-[var(--danger-border)] text-[var(--danger-text)]'
                : liveAlert.tone === 'info'
                  ? 'bg-[var(--info-soft)] border-[var(--info-border)] text-[var(--info-text)]'
                  : 'bg-[var(--success-soft)] border-[var(--success-border)] text-[var(--success-text)]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {liveAlert.tone === 'danger' ? (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : liveAlert.tone === 'info' ? (
                <Info className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-black">{liveAlert.title}</div>
                <div className="text-xs opacity-90 mt-0.5">{liveAlert.message}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLiveAlert(null)}
              aria-label="Alert band karein"
              className="p-1 rounded-lg hover:bg-black/10 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {result && (
          <div
            className={`mt-5 bg-[var(--surface)] border shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-5 transition-transform duration-300 ${
              statusChangedFlash
                ? 'border-[var(--success)] scale-[1.01]'
                : 'border-[var(--border)]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div>
                <div className="text-lg font-black text-[var(--text)] font-mono-num">
                  Order #{result.order_no ?? orderNo.trim()}
                </div>
                <div className="text-xs text-[var(--muted)]">{formatPktDateTime(result.created_at)}</div>
              </div>
              <StatusBadge status={result.status} />
            </div>

            {!isFinalStatus && (
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--success-soft)] border border-[var(--success-border)] rounded-xl px-3.5 py-2 text-xs font-bold text-[var(--success-text)]">
                <span className="inline-flex items-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-live-ping absolute inline-flex h-full w-full rounded-full bg-[var(--success)] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--success)]" />
                  </span>
                  <Radio className="w-3.5 h-3.5" />
                  <span>Live auto-update (har 6 second mein khud refresh)</span>
                </span>
                <div className="flex items-center gap-2">
                  {notifPerm === 'default' && (
                    <button
                      type="button"
                      onClick={() => void handleEnableNotifications()}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--success-border)] text-[var(--success-text)] text-[11px] font-black cursor-pointer"
                    >
                      <Bell className="w-3 h-3" aria-hidden="true" />
                      <span>Alerts On</span>
                    </button>
                  )}
                  {lastUpdated && <span className="opacity-80 tabular-nums">{lastUpdated}</span>}
                </div>
              </div>
            )}

            {result.status === 'cancelled' ? (
              <div className="flex items-center gap-3 bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-xl p-4 text-sm text-[var(--danger-text)]">
                <XCircle className="w-5 h-5 text-[var(--danger)] shrink-0" />
                <span>Ye order cancel ho chuka hai. Mazeed maloomat ke liye {settings.phone_1} par call karein.</span>
              </div>
            ) : (
              <ol className="space-y-3">
                {TRACK_STEPS.map((step, idx) => {
                  const done = currentIdx >= idx;
                  const active = currentIdx === idx;
                  return (
                    <li
                      key={step.key}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2 transition-transform duration-300 ${
                        active ? 'bg-[var(--surface-2)] translate-x-1' : ''
                      }`}
                    >
                      {done ? (
                        <CheckCircle2
                          className={`w-5 h-5 text-[var(--success)] shrink-0 ${
                            active ? 'animate-badge-pop' : ''
                          }`}
                        />
                      ) : (
                        <Clock className="w-5 h-5 text-[var(--muted)] opacity-45 shrink-0" />
                      )}
                      <span
                        className={`text-sm font-bold ${
                          done ? 'text-[var(--text)]' : 'text-[var(--muted)] opacity-60'
                        }`}
                      >
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="border-t border-dashed border-[var(--dashed-border)] pt-3 space-y-2 text-sm tabular-nums">
              {(result.items ?? []).map((it, idx) => (
                <div key={idx} className="flex justify-between text-[var(--soft)]">
                  <span>
                    {it.name} × {it.qty}
                  </span>
                  {typeof it.line_total === 'number' && (
                    <span className="font-bold text-[var(--text)]">{formatRs(it.line_total)}</span>
                  )}
                </div>
              ))}
              {(result.discount ?? 0) > 0 && (
                <div className="flex justify-between font-bold text-[var(--success-text)]">
                  <span>Discount / Loyalty</span>
                  <span>-{formatRs(result.discount)}</span>
                </div>
              )}
              {(result.delivery_fee ?? 0) > 0 && (
                <div className="flex justify-between text-[var(--muted)]">
                  <span>Delivery Fee</span>
                  <span>{formatRs(result.delivery_fee)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-[var(--text)] pt-1.5">
                <span>Total (COD)</span>
                <span className="text-[var(--price)]">{formatRs(result.total)}</span>
              </div>
              {phone.trim() && (
                <div className="pt-2 text-right">
                  <Link
                    to={`/rewards?phone=${encodeURIComponent(phone.trim())}`}
                    className="text-xs font-extrabold text-[var(--price)] hover:underline"
                  >
                    Loyalty Points Balance Dekhein →
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="mt-5">
          <a
            href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] hover:opacity-90 border border-[var(--border)] text-[var(--text)] font-black py-3.5 px-5 rounded-[14px] text-sm transition-colors"
          >
            <Phone className="w-4 h-4 text-[var(--accent-strong)]" aria-hidden="true" />
            <span>Call karein: {settings.phone_1}</span>
          </a>
        </div>
      </main>

      <SiteFooter settings={settings} />
      <FloatingCartButton onOpenCart={() => setCartOpen(true)} />
      <MobileBottomNav />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
