import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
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
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [reprinting, setReprinting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [lastTappedKey, setLastTappedKey] = useState<string | null>(null);
  const tapTimerRef = useRef<number | null>(null);
  const [headerHeight, setHeaderHeight] = useState(58);

  // Keep sticky Bill Panel flush below the sticky AdminLayout header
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

  const totals = useMemo(() => {
    return calculatePosTotals({
      items: cart.map((c) => ({ rate: c.rate, qty: c.qty })),
      discountType,
      discountValue: Number(discountInput) || 0,
      deliveryFee: Number(deliveryInput) || 0,
      amountReceived: receivedInput.trim() === '' ? null : Number(receivedInput),
    });
  }, [cart, discountType, discountInput, deliveryInput, receivedInput]);

  const clearPosCart = () => {
    setCart([]);
    setDiscountType('amount');
    setDiscountInput('');
    setDeliveryInput('');
    setReceivedInput('');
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

    // If previous bill finished and admin taps a new item, start fresh bill automatically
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
      const order = await ordersService.createCounterOrder(
        {
          items: cart.map((c) => ({ type: c.type, id: c.id, qty: c.qty })),
          discount_type: Number(discountInput) > 0 ? discountType : null,
          discount_value: Number(discountInput) || 0,
          delivery_fee: Number(deliveryInput) || 0,
          amount_received: receivedInput.trim() === '' ? null : Number(receivedInput),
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
        <p className="text-xs text-[#a7d8cb] py-3 px-2 text-center bg-[#06231f]/60 rounded-xl border border-dashed border-[#0e5a4d]">
          Neeche se items par tap karein — har tap par 1 quantity add hogi
        </p>
      ) : (
        cart.map((line) => (
          <div
            key={line.key}
            className="flex items-center justify-between gap-2 bg-[#06231f] border border-[#0e5a4d]/70 rounded-xl px-2.5 py-1.5"
          >
            <div className="min-w-0 flex-1">
              <div className="text-xs sm:text-sm font-bold text-white truncate">{line.name}</div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => updateLineQty(line.key, -1)}
                aria-label={`Decrease ${line.name}`}
                className="w-7 h-7 rounded-full bg-[#0b453c] hover:bg-[#0e5a4d] text-white flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-5 text-center text-xs font-black tabular-nums">{line.qty}</span>
              <button
                type="button"
                onClick={() => updateLineQty(line.key, 1)}
                aria-label={`Increase ${line.name}`}
                className="w-7 h-7 rounded-full bg-[#0b453c] hover:bg-[#0e5a4d] text-white flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <div className="text-xs font-black text-[#fb923c] tabular-nums shrink-0 min-w-[48px] text-right">
              {formatRs(line.rate * line.qty)}
            </div>
            <button
              type="button"
              onClick={() => setCart((p) => p.filter((x) => x.key !== line.key))}
              aria-label={`Remove ${line.name}`}
              className="p-1 text-[#a7d8cb] hover:text-[#ef4444] cursor-pointer shrink-0"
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
          className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate"
        >
          Discount
        </label>
        <div className="flex items-center gap-1 h-[52px] min-h-[52px] px-2 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus-within:border-[#f97316]">
          <input
            id={`${idPrefix}-discount`}
            type="number"
            min="0"
            value={discountInput}
            onChange={(e) => setDiscountInput(e.target.value)}
            placeholder="0"
            className="w-full min-w-0 bg-transparent text-white text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
          <div
            role="group"
            aria-label="Discount type"
            className="shrink-0 inline-flex items-center bg-[#08302a] border border-[#0e5a4d] rounded-lg p-0.5"
          >
            <button
              type="button"
              onClick={() => setDiscountType('amount')}
              aria-pressed={discountType === 'amount'}
              className={`px-1.5 py-1 text-[10px] font-black leading-none rounded-md transition-colors cursor-pointer ${
                discountType === 'amount'
                  ? 'bg-[#f97316] text-white'
                  : 'text-[#a7d8cb] hover:text-white'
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
                  ? 'bg-[#f97316] text-white'
                  : 'text-[#a7d8cb] hover:text-white'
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
          className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate"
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
          className="w-full h-[52px] min-h-[52px] px-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>

      {/* 3. Cash Received */}
      <div className="min-w-0 flex flex-col">
        <label
          htmlFor={`${idPrefix}-received`}
          className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate"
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
          className="w-full h-[52px] min-h-[52px] px-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white placeholder-[#a7d8cb]/60 text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
        />
      </div>

      {/* 4. Wapsi (Change) */}
      <div className="min-w-0 flex flex-col">
        <span className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate">
          Wapsi (Change)
        </span>
        <div className="w-full h-[52px] min-h-[52px] px-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] flex items-center justify-end tabular-nums">
          <span
            className={`text-sm font-black ${
              totals.changeGiven !== null ? 'text-[#22c55e]' : 'text-[#a7d8cb]'
            }`}
          >
            {totals.changeGiven !== null ? formatRs(totals.changeGiven) : '—'}
          </span>
        </div>
      </div>
    </div>
  );

  const renderTotalsSummary = () => (
    <div className="space-y-1 text-xs sm:text-sm tabular-nums">
      <div className="flex justify-between gap-2 text-[#a7d8cb]">
        <span>Subtotal</span>
        <span className="font-bold text-white">{formatRs(totals.subtotal)}</span>
      </div>
      <div className="flex justify-between gap-2 text-[#a7d8cb]">
        <span>Discount</span>
        <span className={totals.discount > 0 ? 'font-bold text-[#fca5a5]' : 'font-semibold'}>
          {totals.discount > 0 ? `-${formatRs(totals.discount)}` : formatRs(0)}
        </span>
      </div>
      <div className="flex justify-between gap-2 text-[#a7d8cb]">
        <span>Delivery</span>
        <span className="font-semibold text-white">{formatRs(totals.deliveryFee)}</span>
      </div>
      <div className="flex justify-between gap-2 items-baseline border-t border-dashed border-[#2b7a68] pt-1.5 text-sm xl:text-base font-black text-white">
        <span className="whitespace-nowrap">TOTAL (Cash)</span>
        <span className="text-[#fb923c] text-base xl:text-lg whitespace-nowrap">{formatRs(totals.total)}</span>
      </div>
    </div>
  );

  const billButtonClass =
    'min-h-[56px] h-[56px] rounded-full font-black text-base transition-colors cursor-pointer bg-[#f97316] hover:bg-[#fb923c] text-white shadow-lg disabled:bg-[#0b453c] disabled:text-[#a7d8cb]/60 disabled:border disabled:border-[#0e5a4d] disabled:shadow-none disabled:cursor-not-allowed';

  return (
    <AdminLayout title="Counter Billing (POS)">
      <div className="space-y-4">
        {/* TOP STICKY BILL PANEL (Always visible above Categories + Items) */}
        <div
          style={{ top: `${headerHeight}px` }}
          className="sticky z-20 bg-[#06231f] pt-2 pb-2 -mt-2"
        >
          <section
            aria-label="Counter Bill Panel"
            className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl shadow-[0_12px_28px_rgba(4,26,22,0.85)] max-h-[calc(100dvh-4.5rem)] pb-[env(safe-area-inset-bottom)]"
          >
          {completedOrder ? (
            /* Success State Inside Bill Panel */
            <div className="p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#22c55e]/20 border border-[#22c55e]/40 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[#22c55e]" />
                </div>
                <div className="min-w-0">
                  <div className="text-base sm:text-lg font-black text-white">
                    Bill #{completedOrder.order_no} save ho gaya
                  </div>
                  <div className="text-xs sm:text-sm text-[#a7d8cb] tabular-nums">
                    Total: <span className="font-black text-[#fb923c]">{formatRs(completedOrder.total)}</span>
                    {completedOrder.change_given !== null && completedOrder.change_given !== undefined && (
                      <>
                        {' · '}Wapsi: <span className="font-black text-[#22c55e]">{formatRs(completedOrder.change_given)}</span>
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
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 sm:px-5 rounded-full bg-[#0b453c] hover:bg-[#0e5a4d] border border-[#0e5a4d] text-white font-bold text-sm cursor-pointer disabled:opacity-50"
                >
                  <Printer className="w-4 h-4 text-[#fb923c]" />
                  <span>{reprinting ? 'Printing...' : 'Dobara Print'}</span>
                </button>
                <button
                  type="button"
                  onClick={resetForNewBill}
                  className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 sm:px-6 rounded-full bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-sm shadow-lg cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Naya Bill</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* MOBILE & TABLET PORTRAIT (<1024px): Collapsed Top Bar + Smooth Expandable Details */}
              <div className="lg:hidden">
                <div className="flex items-center justify-between gap-2.5 px-3 py-2.5 sm:px-4">
                  <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center sm:gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-black text-white whitespace-nowrap">
                        Counter Bill <span className="text-[#fb923c] tabular-nums">({totalQty} items)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setMobileDetailsOpen((o) => !o)}
                        aria-expanded={mobileDetailsOpen}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0b453c] hover:bg-[#0e5a4d] border border-[#0e5a4d] text-[11px] font-bold text-[#d7f0e8] cursor-pointer whitespace-nowrap"
                      >
                        <span>Details</span>
                        {mobileDetailsOpen ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="text-xl sm:text-2xl font-black text-[#fb923c] tabular-nums leading-tight sm:ml-auto">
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
                    <div className="border-t border-[#0e5a4d] px-3 py-3 sm:px-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-[#a7d8cb]">
                          Items & Hisaab
                        </span>
                        {cart.length > 0 && (
                          <button
                            type="button"
                            onClick={clearPosCart}
                            className="text-xs font-bold text-[#fca5a5] hover:underline cursor-pointer"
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

              {/* DESKTOP & TABLET LANDSCAPE (>=1024px): Slim 3-Column Horizontal Strip */}
              <div className="hidden lg:grid lg:grid-cols-[1.4fr_1.1fr_1fr] gap-3 p-3.5 items-start">
                {/* Col 1: Counter Bill Header + Cart Lines */}
                <div className="min-w-0 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-black text-white">
                      Counter Bill{' '}
                      <span className="text-[#fb923c] tabular-nums">({totalQty} items)</span>
                    </div>
                    {cart.length > 0 && (
                      <button
                        type="button"
                        onClick={clearPosCart}
                        className="text-xs font-bold text-[#fca5a5] hover:underline cursor-pointer"
                      >
                        Clear Cart
                      </button>
                    )}
                  </div>
                  {renderCartLines()}
                </div>

                {/* Col 2: 2x2 Equal Fields Grid */}
                <div className="min-w-0">
                  {renderFieldsGrid('pos-desk')}
                </div>

                {/* Col 3: Totals Summary + Full-Pill Bill Button */}
                <div className="min-w-0 flex flex-col justify-between gap-2.5 bg-[#06231f]/80 border border-[#0e5a4d]/80 rounded-xl p-2.5">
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
            <Search className="w-4 h-4 text-[#a7d8cb] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="POS item search... maslan paratha, chai, karahi"
              aria-label="Search POS items"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#08302a] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-sm outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar max-w-full">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`shrink-0 px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap ${
                  activeTab === tab
                    ? 'bg-[#f97316] text-white'
                    : 'bg-[#0b453c] text-[#d7f0e8] hover:bg-[#0e5a4d]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {menuLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} className="h-24 bg-[#08302a] rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : menuError ? (
            <ErrorState
              message={menuError instanceof Error ? menuError.message : 'Menu load nahi hua'}
              onRetry={() => refetchMenu()}
            />
          ) : displayedProducts.length === 0 ? (
            <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-6 text-center text-sm text-[#a7d8cb]">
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
                    className={`min-w-0 relative text-left p-3 sm:p-3.5 rounded-2xl border transition-all duration-150 cursor-pointer active:scale-95 min-h-[86px] flex flex-col justify-between ${
                      prod.isAvailable
                        ? isFlashing
                          ? 'bg-[#0e5a4d] border-[#fb923c] ring-2 ring-[#fb923c]/70 scale-[0.98]'
                          : inCartQty > 0
                          ? 'bg-[#0b453c] border-[#f97316]'
                          : 'bg-[#08302a] border-[#0e5a4d] hover:border-[#fb923c]'
                        : 'bg-[#08302a]/40 border-[#0e5a4d]/40 opacity-45 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-sm font-extrabold text-white leading-snug pr-6 break-words">
                      {prod.name}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <span className="text-sm font-black text-[#fb923c] tabular-nums">
                        {formatRs(prod.rate)}
                      </span>
                      {!prod.isAvailable && (
                        <span className="text-[10px] font-black text-[#fca5a5]">Khatam</span>
                      )}
                    </div>
                    {inCartQty > 0 && (
                      <span className="absolute top-2 right-2 bg-[#f97316] text-white text-xs font-black px-2 py-0.5 rounded-full tabular-nums">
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
