import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePrinter } from '../../context/PrinterContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import { calculatePosTotals } from '../../lib/calculations';
import { buildCustomerOrderWhatsAppUrl } from '../../lib/customerPhoneWa';
import { formatRs } from '../../lib/format';
import { buildWaiterWhatsAppUrl } from '../../lib/waiterReceipt';
import { ReceiptPrintView } from '../../printing/ReceiptPrintView';
import { ordersService } from '../../services/ordersService';
import type { Order } from '../../types/db';

interface PosCartLine {
  key: string;
  type: 'item' | 'deal';
  id: number;
  name: string;
  rate: number;
  qty: number;
}

const LINE_EXIT_MS = 165;

export default function PosPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const { printOrder } = usePrinter();
  const { data: menuData, isLoading: menuLoading, error: menuError, refetch: refetchMenu } = useMenu();
  const { data: dealsData } = useDeals();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  const [activeTab, setActiveTab] = useState<string>('Sab');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [removingKeys, setRemovingKeys] = useState<Record<string, boolean>>({});
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
  const [discountInput, setDiscountInput] = useState('');
  const [deliveryInput, setDeliveryInput] = useState('');
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [reprinting, setReprinting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [lastTapped, setLastTapped] = useState<{ key: string; seq: number } | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const removeTimersRef = useRef<Record<string, number>>({});
  const [headerHeight, setHeaderHeight] = useState(58);

  useEffect(() => {
    const headerEl = document.querySelector('header');
    if (!headerEl) return;

    const updateHeight = () => {
      const h = Math.round(headerEl.getBoundingClientRect().height);
      if (h > 0) setHeaderHeight(h);
    };
    updateHeight();

    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateHeight);
    ro.observe(headerEl);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const timers = removeTimersRef.current;
    return () => {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      Object.values(timers).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const tabs = useMemo(() => {
    const cats = (menuData?.categories ?? []).map((c) => c.name);
    return ['Sab', ...cats, 'Deals'];
  }, [menuData?.categories]);

  const displayedProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const isSearching = q.length > 0;
    const list: Array<{
      key: string;
      type: 'item' | 'deal';
      id: number;
      name: string;
      rate: number;
      categoryName: string;
      isAvailable: boolean;
    }> = [];

    if (isSearching || activeTab !== 'Deals') {
      for (const it of menuData?.items ?? []) {
        if (!isSearching && activeTab !== 'Sab' && it.category_name !== activeTab) continue;
        if (
          isSearching &&
          !it.name.toLowerCase().includes(q) &&
          !(it.category_name ?? '').toLowerCase().includes(q)
        ) {
          continue;
        }
        list.push({
          key: `item:${it.id}`,
          type: 'item',
          id: it.id,
          name: it.name,
          rate: it.rate,
          categoryName: it.category_name || 'Menu',
          isAvailable: it.is_available,
        });
      }
    }

    if (isSearching || activeTab === 'Sab' || activeTab === 'Deals') {
      for (const d of dealsData ?? []) {
        if (
          isSearching &&
          !d.name.toLowerCase().includes(q) &&
          !(d.description ?? '').toLowerCase().includes(q)
        ) {
          continue;
        }
        list.push({
          key: `deal:${d.id}`,
          type: 'deal',
          id: d.id,
          name: d.name,
          rate: d.price,
          categoryName: 'Deals',
          isAvailable: d.is_available,
        });
      }
    }

    return list;
  }, [menuData?.items, dealsData, activeTab, search]);

  const activeCart = useMemo(
    () => cart.filter((l) => !removingKeys[l.key]),
    [cart, removingKeys]
  );

  const totals = useMemo(
    () =>
      calculatePosTotals({
        items: activeCart.map((c) => ({ rate: c.rate, qty: c.qty })),
        discountType,
        discountValue: Number(discountInput) || 0,
        deliveryFee: Number(deliveryInput) || 0,
        amountReceived: null,
      }),
    [activeCart, discountType, discountInput, deliveryInput]
  );

  const cancelPendingRemoval = (key: string) => {
    const timer = removeTimersRef.current[key];
    if (timer) {
      window.clearTimeout(timer);
      delete removeTimersRef.current[key];
    }
    setRemovingKeys((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const scheduleLineRemoval = (key: string) => {
    if (removeTimersRef.current[key]) return;
    setRemovingKeys((prev) => ({ ...prev, [key]: true }));
    removeTimersRef.current[key] = window.setTimeout(() => {
      delete removeTimersRef.current[key];
      setCart((prev) => prev.filter((x) => x.key !== key));
      setRemovingKeys((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, LINE_EXIT_MS);
  };

  const clearPosCart = () => {
    Object.values(removeTimersRef.current).forEach((id) => window.clearTimeout(id));
    removeTimersRef.current = {};
    setRemovingKeys({});
    setCart([]);
    setDiscountType('amount');
    setDiscountInput('');
    setDeliveryInput('');
  };

  const resetForNewBill = () => {
    setCompletedOrder(null);
    clearPosCart();
    setMobileDetailsOpen(false);
  };

  const addToPosCart = (prod: (typeof displayedProducts)[number]) => {
    if (!prod.isAvailable) return;

    setLastTapped((prev) => ({ key: prod.key, seq: (prev?.seq ?? 0) + 1 }));
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => setLastTapped(null), 200);

    if (completedOrder) {
      setCompletedOrder(null);
      clearPosCart();
      setCart([
        {
          key: prod.key,
          type: prod.type,
          id: prod.id,
          name: prod.name,
          rate: prod.rate,
          qty: 1,
        },
      ]);
      return;
    }

    if (removingKeys[prod.key]) {
      cancelPendingRemoval(prod.key);
      setCart((prev) =>
        prev.map((l) => (l.key === prod.key ? { ...l, qty: 1 } : l))
      );
      return;
    }

    setCart((prev) => {
      const existing = prev.find((l) => l.key === prod.key);
      if (existing) {
        return prev.map((l) => (l.key === prod.key ? { ...l, qty: l.qty + 1 } : l));
      }
      return [
        ...prev,
        {
          key: prod.key,
          type: prod.type,
          id: prod.id,
          name: prod.name,
          rate: prod.rate,
          qty: 1,
        },
      ];
    });
  };

  const updateLineQty = (key: string, delta: number) => {
    const line = cart.find((l) => l.key === key);
    if (!line || removingKeys[key]) return;
    if (line.qty + delta <= 0) {
      scheduleLineRemoval(key);
      return;
    }
    setCart((prev) =>
      prev.map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l))
    );
  };

  const handleBill = async () => {
    if (activeCart.length === 0 || submitting || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const discVal = Number(discountInput) || 0;
      const order = await ordersService.createCounterOrder(
        {
          items: activeCart.map((c) => ({ type: c.type, id: c.id, qty: c.qty })),
          discount_type: discVal > 0 ? discountType : null,
          discount_value: discVal,
          delivery_fee: Number(deliveryInput) || 0,
          amount_received: null,
        },
        user ? { id: user.id, full_name: user.full_name } : undefined
      );

      setCompletedOrder(order);
      setMobileDetailsOpen(false);
      showToast(`Bill #${order.order_no} save ho gaya`, 'success');

      const printResult = await printOrder(order, settings);
      if (printResult.method === 'bluetooth') {
        showToast(`Bill #${order.order_no} Bluetooth par print ho gaya`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bill save nahi ho saka', 'error');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleReprint = async () => {
    if (!completedOrder || reprinting) return;
    setReprinting(true);
    try {
      const res = await printOrder(completedOrder, settings);
      if (res.method === 'bluetooth') {
        showToast(`Bill #${completedOrder.order_no} printer par bhej diya gaya`, 'success');
      } else {
        window.print();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Print failed', 'error');
    } finally {
      setReprinting(false);
    }
  };

  const completedWaiterWaUrl = completedOrder
    ? buildWaiterWhatsAppUrl(completedOrder, settings)
    : null;
  const completedCustomerWaUrl = completedOrder
    ? buildCustomerOrderWhatsAppUrl({
        phone: completedOrder.customer_phone,
        customerName: completedOrder.customer_name,
        orderNo: completedOrder.order_no,
        total: completedOrder.total,
        status: completedOrder.status,
        cafeName: settings.cafe_name,
      })
    : null;

  const totalQty = activeCart.reduce((s, l) => s + l.qty, 0);

  const renderCartLines = () => (
    <div
      className={
        cart.length > 4
          ? 'max-h-[30vh] overflow-y-auto pr-1 space-y-1.5'
          : 'space-y-1.5'
      }
    >
      {cart.length === 0 ? (
        <p className="text-xs text-[var(--muted)] py-3 px-2 text-center bg-[var(--bg)] rounded-xl border border-dashed border-[var(--border)]">
          Neeche se items par tap karein — har tap par 1 quantity add hogi
        </p>
      ) : (
        cart.map((line) => {
          const isRemoving = Boolean(removingKeys[line.key]);
          return (
            <div
              key={line.key}
              className={`flex flex-wrap xl:flex-nowrap items-center justify-between gap-x-2 gap-y-1 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-2.5 py-2 ${
                isRemoving ? 'pos-line-out' : 'pos-line-in'
              }`}
            >
              <div className="min-w-0 flex-1 basis-[calc(100%-84px)] xl:basis-auto">
                <div className="text-xs sm:text-sm font-bold text-[var(--text)] truncate">
                  {line.name}
                </div>
              </div>
              <div className="text-xs font-black text-[var(--price)] tabular-nums shrink-0 min-w-[56px] text-right xl:order-3">
                {formatRs(line.rate * line.qty)}
              </div>
              <div className="flex items-center justify-between w-full xl:w-auto xl:justify-end gap-1 xl:gap-0.5 shrink-0 xl:order-2">
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => updateLineQty(line.key, -1)}
                    aria-label={`Decrease ${line.name}`}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 active:scale-95 text-[var(--qty-text)] flex items-center justify-center cursor-pointer transition-transform disabled:opacity-50"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span
                    key={line.qty}
                    className="w-6 text-center text-xs sm:text-sm font-black tabular-nums pos-badge-bounce"
                  >
                    {line.qty}
                  </span>
                  <button
                    type="button"
                    disabled={isRemoving}
                    onClick={() => updateLineQty(line.key, 1)}
                    aria-label={`Increase ${line.name}`}
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 active:scale-95 text-[var(--qty-text)] flex items-center justify-center cursor-pointer transition-transform disabled:opacity-50"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  disabled={isRemoving}
                  onClick={() => scheduleLineRemoval(line.key)}
                  aria-label={`Remove ${line.name}`}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-1 rounded-full flex items-center justify-center text-[var(--muted)] hover:text-[var(--danger)] active:scale-95 cursor-pointer shrink-0 transition-colors disabled:opacity-50 xl:hidden"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <button
                type="button"
                disabled={isRemoving}
                onClick={() => scheduleLineRemoval(line.key)}
                aria-label={`Remove ${line.name}`}
                className="hidden xl:flex xl:order-4 w-11 h-11 min-w-[44px] min-h-[44px] -mr-1.5 rounded-full items-center justify-center text-[var(--muted)] hover:text-[var(--danger)] active:scale-95 cursor-pointer shrink-0 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          );
        })
      )}
    </div>
  );

  const renderFieldsGrid = (idPrefix: string) => (
    <div className="grid grid-cols-2 gap-2.5">
      {/* 1. Discount with in-input Rs | % segmented toggle */}
      <div className="min-w-0 flex flex-col">
        <label
          htmlFor={`${idPrefix}-discount`}
          className="block text-[11px] font-bold text-[var(--muted)] mb-1 leading-tight whitespace-nowrap truncate"
        >
          Discount
        </label>
        <div className="flex items-center gap-1 h-[52px] min-h-[52px] pl-2.5 pr-1 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus-within:border-[var(--accent-strong)]">
          <input
            id={`${idPrefix}-discount`}
            type="number"
            min="0"
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            placeholder="0"
            className="w-full min-w-[44px] bg-transparent text-[var(--text)] text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <div
            role="group"
            aria-label="Discount type"
            className="shrink-0 inline-flex items-center bg-[var(--surface-2)] border border-[var(--border)] rounded-lg p-0.5"
          >
            <button
              type="button"
              onClick={() => setDiscountType('amount')}
              aria-pressed={discountType === 'amount'}
              className={`min-w-[34px] sm:min-w-[38px] min-h-[42px] px-1.5 text-xs font-black leading-none rounded-md transition-colors cursor-pointer ${
                discountType === 'amount'
                  ? 'bg-[var(--accent-strong)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              Rs
            </button>
            <button
              type="button"
              onClick={() => setDiscountType('percent')}
              aria-pressed={discountType === 'percent'}
              className={`min-w-[32px] sm:min-w-[36px] min-h-[42px] px-1.5 text-xs font-black leading-none rounded-md transition-colors cursor-pointer ${
                discountType === 'percent'
                  ? 'bg-[var(--accent-strong)] text-white'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              %
            </button>
          </div>
        </div>
      </div>

      {/* 2. Delivery (Rs) */}
      <div className="min-w-0 flex flex-col">
        <label
          htmlFor={`${idPrefix}-delivery`}
          className="block text-[11px] font-bold text-[var(--muted)] mb-1 leading-tight whitespace-nowrap truncate"
        >
          Delivery (Rs)
        </label>
        <input
          id={`${idPrefix}-delivery`}
          type="number"
          min="0"
          value={deliveryInput}
          onChange={(e) => setDeliveryInput(e.target.value)}
          placeholder="0"
          className="w-full h-[52px] min-h-[52px] px-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>
    </div>
  );

  const renderTotalsSummary = () => (
    <div className="space-y-1 text-xs sm:text-sm tabular-nums">
      <div className="flex justify-between gap-2 text-[var(--muted)]">
        <span>Subtotal</span>
        <span className="font-bold text-[var(--text)]">{formatRs(totals.subtotal)}</span>
      </div>
      <div className="flex justify-between gap-2 text-[var(--muted)]">
        <span>Discount</span>
        <span className={totals.discount > 0 ? 'font-bold text-[var(--danger-text)]' : 'font-semibold'}>
          {totals.discount > 0 ? `-${formatRs(totals.discount)}` : formatRs(0)}
        </span>
      </div>
      <div className="flex justify-between gap-2 text-[var(--muted)]">
        <span>Delivery</span>
        <span className="font-semibold text-[var(--text)]">{formatRs(totals.deliveryFee)}</span>
      </div>
      <div className="flex justify-between gap-2 items-baseline border-t border-dashed border-[var(--dashed-border)] pt-1.5 text-sm xl:text-base font-black text-[var(--text)]">
        <span className="whitespace-nowrap">TOTAL</span>
        <span
          key={totals.total}
          className="text-[var(--price)] text-base xl:text-lg whitespace-nowrap pos-amount-tick"
        >
          {formatRs(totals.total)}
        </span>
      </div>
    </div>
  );

  const billButtonClass = `pos-bill-btn min-h-[56px] h-[56px] rounded-full font-black text-base cursor-pointer bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white shadow-lg disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:border disabled:border-[var(--border)] disabled:shadow-none disabled:cursor-not-allowed ${
    activeCart.length > 0 && !submitting ? 'pos-bill-ready' : ''
  }`;

  return (
    <AdminLayout title="Counter Billing (POS)">
      <div className="space-y-4">
        {/* TOP STICKY BILL PANEL (Always visible above Categories + Items) */}
        <div
          style={{ top: `${headerHeight}px` }}
          className="sticky z-20 bg-[var(--bg)] pt-2 pb-2 -mt-2"
        >
          <section
            aria-label="Counter Bill Panel"
            className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-[var(--pos-shadow)] max-h-[calc(100dvh-4.5rem)] pb-[env(safe-area-inset-bottom)]"
          >
            {completedOrder ? (
              <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 pos-success-in">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full bg-[var(--success-soft)] border border-[var(--success-border)] flex items-center justify-center shrink-0">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className="w-6 h-6 text-[var(--success)]"
                    >
                      <path
                        d="M5 12.5l4.5 4.5L19 7.5"
                        stroke="currentColor"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="pos-check-draw"
                      />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="text-base sm:text-lg font-black text-[var(--text)]">
                      Bill #{completedOrder.order_no} save ho gaya
                    </div>
                    <div className="text-xs sm:text-sm text-[var(--muted)] tabular-nums">
                      Total:{' '}
                      <span className="font-black text-[var(--price)]">
                        {formatRs(completedOrder.total)}
                      </span>
                      {completedOrder.customer_phone && (
                        <>
                          {' · '}
                          {completedCustomerWaUrl ? (
                            <a
                              href={completedCustomerWaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid="admin-customer-wa-link"
                              className="inline-flex items-center gap-1 font-bold text-[var(--success-text)] hover:underline"
                            >
                              <MessageCircle className="w-3 h-3 shrink-0" />
                              <span>{completedOrder.customer_phone}</span>
                            </a>
                          ) : (
                            <span className="font-bold text-[var(--soft)]">
                              {completedOrder.customer_phone}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleReprint}
                    disabled={reprinting}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[48px] px-4 sm:px-5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm cursor-pointer active:scale-95 transition-transform disabled:opacity-50 whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4 text-[var(--accent-strong)] shrink-0" />
                    <span>{reprinting ? 'Printing...' : 'Dobara Print'}</span>
                  </button>
                  {completedWaiterWaUrl && (
                    <a
                      href={completedWaiterWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => showToast('Waiter WhatsApp chat direct khul rahi hai.', 'success')}
                      data-testid="pos-waiter-wa-btn"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[48px] px-4 sm:px-5 rounded-full bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] font-black text-xs sm:text-sm cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" />
                      <span>Waiter ko WhatsApp par Receipt Bhejein</span>
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={resetForNewBill}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[48px] px-5 sm:px-6 rounded-full bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm shadow-lg cursor-pointer active:scale-95 transition-transform whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Naya Bill</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* MOBILE & TABLET PORTRAIT (<1024px) */}
                <div className="lg:hidden">
                  <div className="flex items-center justify-between gap-2.5 px-3 py-2.5 sm:px-4">
                    <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:gap-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black text-[var(--text)] whitespace-nowrap">
                          Counter Bill{' '}
                          <span className="text-[var(--accent-strong)] tabular-nums">
                            ({totalQty} items)
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setMobileDetailsOpen((o) => !o)}
                          aria-expanded={mobileDetailsOpen}
                          className="inline-flex items-center justify-center gap-1 min-h-[44px] px-3 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-xs font-bold text-[var(--soft)] cursor-pointer whitespace-nowrap active:scale-95 transition-transform"
                        >
                          <span>Details</span>
                          {mobileDetailsOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <div
                        key={totals.total}
                        className="text-xl sm:text-2xl font-black text-[var(--price)] tabular-nums leading-tight sm:ml-auto pos-amount-tick"
                      >
                        {formatRs(totals.total)}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={activeCart.length === 0 || submitting}
                      onClick={handleBill}
                      className={`${billButtonClass} shrink-0 px-6 sm:px-8`}
                    >
                      {submitting ? 'Saving...' : 'Bill'}
                    </button>
                  </div>

                  {/* Smooth Expand Drawer (<1024px) */}
                  <div
                    className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                      mobileDetailsOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-[var(--border)] px-3 py-3 sm:px-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--muted)]">
                            Items & Hisaab
                          </span>
                          {activeCart.length > 0 && (
                            <button
                              type="button"
                              onClick={clearPosCart}
                              className="min-h-[44px] px-2 text-xs font-bold text-[var(--danger-text)] hover:underline cursor-pointer"
                            >
                              Clear Cart
                            </button>
                          )}
                        </div>

                        {renderCartLines()}
                        {renderFieldsGrid('pos-mob')}
                        {renderTotalsSummary()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* DESKTOP & TABLET LANDSCAPE (>=1024px) */}
                <div className="hidden lg:grid lg:grid-cols-[1.45fr_1fr_0.95fr] gap-3 p-3.5 items-start">
                  <div className="min-w-0 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-sm font-black text-[var(--text)]">
                        Counter Bill{' '}
                        <span className="text-[var(--accent-strong)] tabular-nums">
                          ({totalQty} items)
                        </span>
                      </div>
                      {activeCart.length > 0 && (
                        <button
                          type="button"
                          onClick={clearPosCart}
                          className="min-h-[44px] px-2 -my-2 text-xs font-bold text-[var(--danger-text)] hover:underline cursor-pointer"
                        >
                          Clear Cart
                        </button>
                      )}
                    </div>
                    {renderCartLines()}
                  </div>

                  <div className="min-w-0">{renderFieldsGrid('pos-desk')}</div>

                  <div className="min-w-0 flex flex-col justify-between gap-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-xl p-2.5">
                    {renderTotalsSummary()}
                    <button
                      type="button"
                      disabled={activeCart.length === 0 || submitting}
                      onClick={handleBill}
                      className={`${billButtonClass} w-full px-3`}
                    >
                      {submitting ? (
                        'Bill Save Ho Raha Hai...'
                      ) : (
                        <span key={totals.total} className="pos-amount-tick">
                          Bill — {formatRs(totals.total)}
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        {/* CATEGORIES + ITEMS BELOW BILL PANEL */}
        <section aria-label="POS Menu Selection" className="space-y-3.5">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="POS item search... maslan paratha, chai, karahi"
              aria-label="Search POS items"
              className="w-full min-h-[46px] pl-10 pr-4 py-3 rounded-xl bg-[var(--surface)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-sm outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar max-w-full">
            {tabs.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  aria-pressed={active}
                  className={`pos-tab-pill shrink-0 min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap border ${
                    active
                      ? 'bg-[var(--accent-strong)] text-white border-[var(--accent-strong)] shadow-sm'
                      : 'bg-[var(--tab-bg)] text-[var(--tab-text)] border-[var(--border)] hover:border-[var(--accent-strong)]/50'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {menuLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="h-24 rounded-2xl pos-shimmer" />
              ))}
            </div>
          ) : menuError ? (
            <ErrorState
              message={menuError instanceof Error ? menuError.message : 'Menu load nahi hua'}
              onRetry={() => refetchMenu()}
            />
          ) : displayedProducts.length === 0 ? (
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 text-center text-sm text-[var(--muted)]">
              Koi item nahi mila. Search clear karein ya doosri category chunein.
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 pb-4">
              {displayedProducts.map((prod) => {
                const inCartQty = !completedOrder
                  ? activeCart.find((c) => c.key === prod.key)?.qty ?? 0
                  : 0;
                const isTapped = lastTapped?.key === prod.key;
                return (
                  <button
                    key={prod.key}
                    type="button"
                    disabled={!prod.isAvailable}
                    onClick={() => addToPosCart(prod)}
                    className={`min-w-0 relative text-left p-3 sm:p-3.5 rounded-2xl border transition-colors duration-150 cursor-pointer min-h-[86px] flex flex-col justify-between shadow-[var(--card-shadow)] ${
                      prod.isAvailable
                        ? isTapped
                          ? 'bg-[var(--surface-2)] border-[var(--accent-strong)] ring-2 ring-[var(--accent)]/50 pos-card-pop'
                          : inCartQty > 0
                          ? 'bg-[var(--surface-2)] border-[var(--accent-strong)]'
                          : 'bg-[var(--surface)] border-[var(--border)] hover:border-[var(--accent-strong)]'
                        : 'bg-[var(--surface)] border-[var(--border)] opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-sm font-extrabold text-[var(--text)] leading-snug pr-6 break-words">
                      {prod.name}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-sm font-black text-[var(--price)] tabular-nums">
                        {formatRs(prod.rate)}
                      </span>
                      {!prod.isAvailable && (
                        <span className="text-[10px] font-black text-[var(--danger-text)]">
                          Khatam
                        </span>
                      )}
                    </div>
                    {inCartQty > 0 && (
                      <span
                        key={inCartQty}
                        className="absolute top-2 right-2 bg-[var(--accent-strong)] text-white text-xs font-black px-2 py-0.5 rounded-full tabular-nums pos-badge-bounce"
                      >
                        {inCartQty}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Hidden Thermal Print Container for Browser/System Print fallback */}
      {completedOrder && (
        <div className="hidden print:block">
          <ReceiptPrintView order={completedOrder} settings={settings} />
        </div>
      )}
    </AdminLayout>
  );
}
