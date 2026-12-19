import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Gift,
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
import { formatRs } from '../../lib/format';
import {
  DEFAULT_LOYALTY_CONFIG,
  calculatePointsEarned,
  calculateRedemptionDiscountRs,
  type LoyaltyLookupResult,
} from '../../lib/loyalty';
import { isValidPkMobile } from '../../lib/validators';
import { ReceiptPrintView } from '../../printing/ReceiptPrintView';
import { loyaltyService } from '../../services/loyaltyService';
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
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
  const [discountInput, setDiscountInput] = useState('');
  const [deliveryInput, setDeliveryInput] = useState('');
  const [receivedInput, setReceivedInput] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [loyaltyLookup, setLoyaltyLookup] = useState<LoyaltyLookupResult | null>(null);
  const [redeemLoyalty, setRedeemLoyalty] = useState(false);
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [reprinting, setReprinting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [lastTappedKey, setLastTappedKey] = useState<string | null>(null);
  const tapTimerRef = useRef<number | null>(null);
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
    return () => {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    };
  }, []);

  const tabs = useMemo(() => {
    const cats = (menuData?.categories ?? []).map((c) => c.name);
    return ['Sab', ...cats, 'Deals'];
  }, [menuData?.categories]);

  const displayedProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: Array<{
      key: string;
      type: 'item' | 'deal';
      id: number;
      name: string;
      rate: number;
      categoryName: string;
      isAvailable: boolean;
    }> = [];

    if (activeTab !== 'Deals') {
      for (const it of menuData?.items ?? []) {
        if (activeTab !== 'Sab' && it.category_name !== activeTab) continue;
        if (q && !it.name.toLowerCase().includes(q)) continue;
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

    if (activeTab === 'Sab' || activeTab === 'Deals') {
      for (const d of dealsData ?? []) {
        if (q && !d.name.toLowerCase().includes(q)) continue;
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

  const rawSubtotal = useMemo(() => cart.reduce((s, c) => s + c.rate * c.qty, 0), [cart]);

  useEffect(() => {
    const clean = customerPhone.trim();
    if (!isValidPkMobile(clean)) {
      setLoyaltyLookup(null);
      setRedeemLoyalty(false);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(async () => {
      try {
        const res = await loyaltyService.lookupByPhone(clean, rawSubtotal);
        if (!cancelled) {
          setLoyaltyLookup(res);
          if (res.redeemable_points === 0) setRedeemLoyalty(false);
        }
      } catch {
        if (!cancelled) setLoyaltyLookup(null);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [customerPhone, rawSubtotal]);

  const loyaltyConfig = loyaltyLookup?.config ?? DEFAULT_LOYALTY_CONFIG;
  const activeLoyaltyPts = redeemLoyalty ? loyaltyLookup?.redeemable_points ?? 0 : 0;
  const activeLoyaltyDiscount = calculateRedemptionDiscountRs(activeLoyaltyPts, loyaltyConfig);

  const totals = useMemo(() => {
    const base = calculatePosTotals({
      items: cart.map((c) => ({ rate: c.rate, qty: c.qty })),
      discountType,
      discountValue: Number(discountInput) || 0,
      deliveryFee: Number(deliveryInput) || 0,
      amountReceived: receivedInput.trim() === '' ? null : Number(receivedInput),
    });
    if (activeLoyaltyDiscount <= 0) return base;
    const combinedDiscount = Math.min(base.subtotal, base.discount + activeLoyaltyDiscount);
    const total = Math.max(0, base.subtotal - combinedDiscount + base.deliveryFee);
    const received = receivedInput.trim() === '' ? null : Number(receivedInput);
    const changeGiven = received !== null && Number.isFinite(received) ? Math.round(received) - total : null;
    return { ...base, discount: combinedDiscount, total, changeGiven };
  }, [cart, discountType, discountInput, deliveryInput, receivedInput, activeLoyaltyDiscount]);

  const clearPosCart = () => {
    setCart([]);
    setDiscountType('amount');
    setDiscountInput('');
    setDeliveryInput('');
    setReceivedInput('');
    setCustomerPhone('');
    setLoyaltyLookup(null);
    setRedeemLoyalty(false);
  };

  const resetForNewBill = () => {
    setCompletedOrder(null);
    clearPosCart();
    setMobileDetailsOpen(false);
  };

  const addToPosCart = (prod: (typeof displayedProducts)[number]) => {
    if (!prod.isAvailable) return;

    setLastTappedKey(prod.key);
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => setLastTappedKey(null), 220);

    if (completedOrder) {
      setCompletedOrder(null);
      setDiscountType('amount');
      setDiscountInput('');
      setDeliveryInput('');
      setReceivedInput('');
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
    setCart((prev) =>
      prev
        .map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l))
        .filter((l) => l.qty > 0)
    );
  };

  const handleBill = async () => {
    if (cart.length === 0 || submitting || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const validPhone = isValidPkMobile(customerPhone.trim()) ? customerPhone.trim() : null;
      const effectiveDiscountValue =
        activeLoyaltyDiscount > 0
          ? totals.discount
          : Number(discountInput) || 0;
      const effectiveDiscountType: 'amount' | 'percent' | null =
        activeLoyaltyDiscount > 0
          ? 'amount'
          : Number(discountInput) > 0
            ? discountType
            : null;
      const order = await ordersService.createCounterOrder(
        {
          items: cart.map((c) => ({ type: c.type, id: c.id, qty: c.qty })),
          discount_type: effectiveDiscountType,
          discount_value: effectiveDiscountValue,
          delivery_fee: Number(deliveryInput) || 0,
          amount_received: receivedInput.trim() === '' ? null : Number(receivedInput),
          customer_phone: validPhone,
          loyalty_points_redeemed: activeLoyaltyPts > 0 ? activeLoyaltyPts : undefined,
          loyalty_discount: activeLoyaltyDiscount > 0 ? activeLoyaltyDiscount : undefined,
          note:
            activeLoyaltyPts > 0
              ? `[LOYALTY: -${activeLoyaltyPts} pts = -Rs ${activeLoyaltyDiscount}]`
              : null,
        },
        user ? { id: user.id, full_name: user.full_name } : undefined
      );

      setCompletedOrder(order);
      setMobileDetailsOpen(false);
      const ptsNote = validPhone
        ? ` · +${calculatePointsEarned(Math.max(0, order.subtotal - order.discount), loyaltyConfig)} pts`
        : '';
      showToast(`Bill #${order.order_no} save ho gaya${ptsNote}`, 'success');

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

  const totalQty = cart.reduce((s, l) => s + l.qty, 0);

  const renderCartLines = () => (
    <div
      className={
        cart.length > 4
          ? 'max-h-[28vh] overflow-y-auto pr-1 space-y-1.5'
          : 'space-y-1.5'
      }
    >
      {cart.length === 0 ? (
        <p className="text-xs text-[var(--muted)] py-3 px-2 text-center bg-[var(--bg)] rounded-xl border border-dashed border-[var(--border)]">
          Neeche se items par tap karein — har tap par 1 quantity add hogi
        </p>
      ) : (
        cart.map((line) => (
          <div
            key={line.key}
            className="flex items-center justify-between gap-2 bg-[var(--bg)] border border-[var(--border)] rounded-xl px-2.5 py-1.5"
          >
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-bold text-[var(--text)] truncate">{line.name}</div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => updateLineQty(line.key, -1)}
                aria-label={`Decrease ${line.name}`}
                className="w-7 h-7 rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-5 text-center text-xs font-black tabular-nums">{line.qty}</span>
              <button
                type="button"
                onClick={() => updateLineQty(line.key, 1)}
                aria-label={`Increase ${line.name}`}
                className="w-7 h-7 rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <div className="text-xs font-black text-[var(--price)] tabular-nums shrink-0 min-w-[48px] text-right">
              {formatRs(line.rate * line.qty)}
            </div>
            <button
              type="button"
              onClick={() => setCart((p) => p.filter((x) => x.key !== line.key))}
              aria-label={`Remove ${line.name}`}
              className="p-1 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))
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
        <div className="flex items-center gap-1 h-[52px] min-h-[52px] px-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus-within:border-[var(--accent-strong)]">
          <input
            id={`${idPrefix}-discount`}
            type="number"
            min="0"
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            placeholder="0"
            className="w-full min-w-0 bg-transparent text-[var(--text)] text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
              className={`px-1.5 py-1 text-[10px] font-black leading-none rounded-md transition-colors cursor-pointer ${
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
              className={`px-1.5 py-1 text-[10px] font-black leading-none rounded-md transition-colors cursor-pointer ${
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

      {/* 3. Cash Received */}
      <div className="min-w-0 flex flex-col">
        <label
          htmlFor={`${idPrefix}-received`}
          className="block text-[11px] font-bold text-[var(--muted)] mb-1 leading-tight whitespace-nowrap truncate"
        >
          Cash Received
        </label>
        <input
          id={`${idPrefix}-received`}
          type="number"
          min="0"
          value={receivedInput}
          onChange={(e) => setReceivedInput(e.target.value)}
          placeholder="Optional"
          className="w-full h-[52px] min-h-[52px] px-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>

      {/* 4. Wapsi (Change) */}
      <div className="min-w-0 flex flex-col">
        <span className="block text-[11px] font-bold text-[var(--muted)] mb-1 leading-tight whitespace-nowrap truncate">
          Wapsi (Change)
        </span>
        <div className="w-full h-[52px] min-h-[52px] px-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] flex items-center justify-end tabular-nums">
          <span
            className={`text-sm font-black ${
              totals.changeGiven !== null ? 'text-[var(--success)]' : 'text-[var(--muted)]'
            }`}
          >
            {totals.changeGiven !== null ? formatRs(totals.changeGiven) : '—'}
          </span>
        </div>
      </div>

      {/* 5. Optional Loyalty Customer Phone */}
      <div className="col-span-2 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <label
            htmlFor={`${idPrefix}-loyalty-phone`}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--muted)] leading-tight"
          >
            <Gift className="w-3 h-3 text-[var(--accent-strong)]" />
            <span>Loyalty Phone (Optional)</span>
          </label>
          {loyaltyLookup?.account && (
            <span className="text-[11px] font-black text-[var(--price)] tabular-nums">
              {loyaltyLookup.account.points_balance} pts ({formatRs(loyaltyLookup.balance_value_rs)})
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <input
            id={`${idPrefix}-loyalty-phone`}
            type="tel"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="03xx xxxxxxx"
            className="flex-1 min-w-0 h-[40px] px-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-xs font-bold outline-none tabular-nums"
          />
          {loyaltyLookup && loyaltyLookup.redeemable_points > 0 && (
            <button
              type="button"
              onClick={() => setRedeemLoyalty((v) => !v)}
              className={`shrink-0 h-[40px] px-3 rounded-xl text-[11px] font-black cursor-pointer transition-colors ${
                redeemLoyalty
                  ? 'bg-[var(--success)] text-[var(--success-fg)]'
                  : 'bg-[var(--accent-strong)] text-white'
              }`}
            >
              {redeemLoyalty ? `−${formatRs(activeLoyaltyDiscount)} ✓` : `Redeem ${loyaltyLookup.redeemable_points}p`}
            </button>
          )}
        </div>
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
        <span className="whitespace-nowrap">TOTAL (Cash)</span>
        <span className="text-[var(--price)] text-base xl:text-lg whitespace-nowrap">{formatRs(totals.total)}</span>
      </div>
    </div>
  );

  const billButtonClass =
    'min-h-[56px] h-[56px] rounded-full font-black text-base transition-colors cursor-pointer bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white shadow-lg disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:border disabled:border-[var(--border)] disabled:shadow-none disabled:cursor-not-allowed';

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
            <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[var(--success-soft)] border border-[var(--success-border)] flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[var(--success)]" />
                </div>
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-black text-[var(--text)]">
                    Bill #{completedOrder.order_no} save ho gaya
                  </div>
                  <div className="text-xs sm:text-sm text-[var(--muted)] tabular-nums">
                    Total: <span className="font-black text-[var(--price)]">{formatRs(completedOrder.total)}</span>
                    {completedOrder.change_given !== null && completedOrder.change_given !== undefined && (
                      <>
                        {' · '}Wapsi: <span className="font-black text-[var(--success)]">{formatRs(completedOrder.change_given)}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleReprint}
                  disabled={reprinting}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 sm:px-5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-[var(--accent-strong)]" />
                  <span>{reprinting ? 'Printing...' : 'Dobara Print'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetForNewBill}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 sm:px-6 rounded-full bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm shadow-lg cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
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
                        Counter Bill <span className="text-[var(--accent-strong)] tabular-nums">({totalQty} items)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setMobileDetailsOpen((o) => !o)}
                        aria-expanded={mobileDetailsOpen}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[11px] font-bold text-[var(--soft)] cursor-pointer whitespace-nowrap"
                      >
                        <span>Details</span>
                        {mobileDetailsOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-[var(--price)] tabular-nums leading-tight sm:ml-auto">
                      {formatRs(totals.total)}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={cart.length === 0 || submitting}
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
                        {cart.length > 0 && (
                          <button
                            type="button"
                            onClick={clearPosCart}
                            className="text-xs font-bold text-[var(--danger-text)] hover:underline cursor-pointer"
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
              <div className="hidden lg:grid lg:grid-cols-[1.4fr_1.1fr_1fr] gap-3 p-3.5 items-start">
                <div className="min-w-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-black text-[var(--text)]">
                      Counter Bill{' '}
                      <span className="text-[var(--accent-strong)] tabular-nums">({totalQty} items)</span>
                    </div>
                    {cart.length > 0 && (
                      <button
                        type="button"
                        onClick={clearPosCart}
                        className="text-xs font-bold text-[var(--danger-text)] hover:underline cursor-pointer"
                      >
                        Clear Cart
                      </button>
                    )}
                  </div>
                  {renderCartLines()}
                </div>

                <div className="min-w-0">
                  {renderFieldsGrid('pos-desk')}
                </div>

                <div className="min-w-0 flex flex-col justify-between gap-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-xl p-2.5">
                  {renderTotalsSummary()}
                  <button
                    type="button"
                    disabled={cart.length === 0 || submitting}
                    onClick={handleBill}
                    className={`${billButtonClass} w-full px-3`}
                  >
                    {submitting ? 'Bill Save Ho Raha Hai...' : `Bill — ${formatRs(totals.total)}`}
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
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--surface)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-sm outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar max-w-full">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap border ${
                  activeTab === tab
                    ? 'bg-[var(--accent-strong)] text-white border-[var(--accent-strong)]'
                    : 'bg-[var(--tab-bg)] text-[var(--tab-text)] border-[var(--border)] hover:border-[var(--accent-strong)]/50'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {menuLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="h-24 bg-[var(--skeleton-bg)] rounded-2xl animate-pulse" />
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
                  ? cart.find((c) => c.key === prod.key)?.qty ?? 0
                  : 0;
                const isFlashing = lastTappedKey === prod.key;
                return (
                  <button
                    key={prod.key}
                    type="button"
                    disabled={!prod.isAvailable}
                    onClick={() => addToPosCart(prod)}
                    className={`min-w-0 relative text-left p-3 sm:p-3.5 rounded-2xl border transition-all duration-150 cursor-pointer active:scale-95 min-h-[86px] flex flex-col justify-between shadow-[var(--card-shadow)] ${
                      prod.isAvailable
                        ? isFlashing
                          ? 'bg-[var(--surface-2)] border-[var(--accent-strong)] ring-2 ring-[var(--accent)]/60 scale-[0.98]'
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
                        <span className="text-[10px] font-black text-[var(--danger-text)]">Khatam</span>
                      )}
                    </div>
                    {inCartQty > 0 && (
                      <span className="absolute top-2 right-2 bg-[var(--accent-strong)] text-white text-xs font-black px-2 py-0.5 rounded-full tabular-nums">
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
