import { useMemo, useState } from 'react';
import { Minus, Plus, Search, ShoppingCart, Trash2, X } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePrinter } from '../../context/PrinterContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import { calculatePosTotals } from '../../lib/calculations';
import { formatRs } from '../../lib/format';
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
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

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

  const addToPosCart = (prod: (typeof displayedProducts)[number]) => {
    if (!prod.isAvailable) return;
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

  const clearPosCart = () => {
    setCart([]);
    setDiscountInput('');
    setDeliveryInput('');
    setReceivedInput('');
  };

  const handleBill = async () => {
    if (cart.length === 0 || submitting) return;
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
      setMobileCartOpen(false);
      showToast(`Bill #${order.order_no} save ho gaya`, 'success');

      const printResult = await printOrder(order, settings);
      if (printResult.method === 'bluetooth') {
        showToast(`Bill #${order.order_no} Bluetooth par print ho gaya`, 'success');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bill save nahi ho saka', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const totalQty = cart.reduce((s, l) => s + l.qty, 0);

  const renderCartContent = (isSheet = false) => (
    <div className="flex flex-col flex-1 min-h-0 max-h-[100dvh] overflow-y-auto">
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-4 pt-4 pb-3 border-b border-[#0e5a4d]">
        <h2 className="text-base font-black text-white">
          Counter Bill <span className="text-[#fb923c] tabular-nums">({totalQty})</span>
        </h2>
        <div className="flex items-center gap-3">
          {cart.length > 0 && (
            <button
              type="button"
              onClick={clearPosCart}
              className="text-xs font-bold text-[#fca5a5] hover:underline cursor-pointer"
            >
              Clear Cart
            </button>
          )}
          {isSheet && (
            <button
              type="button"
              onClick={() => setMobileCartOpen(false)}
              aria-label="Close POS cart"
              className="p-1.5 rounded-full bg-[#0b453c] hover:bg-[#0e5a4d] text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Part 1: Scrollable Cart Items */}
      <div className="flex-1 min-h-[76px] overflow-y-auto px-4 py-3 space-y-2">
        {cart.length === 0 ? (
          <div className="text-center py-6 text-xs text-[#a7d8cb]">
            Left side se items par tap karein — har tap par 1 quantity add hogi.
          </div>
        ) : (
          cart.map((line) => (
            <div
              key={line.key}
              className="flex items-center justify-between gap-2 bg-[#06231f] border border-[#0e5a4d]/70 rounded-xl px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-white truncate">{line.name}</div>
                <div className="text-xs text-[#fb923c] font-bold tabular-nums">
                  {formatRs(line.rate)} × {line.qty} = {formatRs(line.rate * line.qty)}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => updateLineQty(line.key, -1)}
                  aria-label={`Decrease ${line.name}`}
                  className="w-8 h-8 rounded-full bg-[#0b453c] hover:bg-[#0e5a4d] text-white flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-6 text-center text-sm font-black tabular-nums">{line.qty}</span>
                <button
                  type="button"
                  onClick={() => updateLineQty(line.key, 1)}
                  aria-label={`Increase ${line.name}`}
                  className="w-8 h-8 rounded-full bg-[#0b453c] hover:bg-[#0e5a4d] text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setCart((p) => p.filter((x) => x.key !== line.key))}
                  aria-label={`Remove ${line.name}`}
                  className="p-1.5 text-[#a7d8cb] hover:text-[#ef4444] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Part 2: Middle 2x2 Fields Grid + Totals Summary */}
      <div className="shrink-0 border-t border-[#0e5a4d] px-4 pt-3 pb-2 space-y-2.5 text-xs bg-[#08302a]">
        <div className="grid grid-cols-2 gap-2.5">
          {/* 1. Discount with in-input Rs | % segmented toggle */}
          <div className="min-w-0 flex flex-col">
            <label
              htmlFor="pos-discount"
              className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate"
            >
              Discount
            </label>
            <div className="flex items-center gap-1.5 h-[52px] min-h-[52px] px-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus-within:border-[#f97316]">
              <input
                id="pos-discount"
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
                  className={`px-1.5 py-1 text-[11px] font-black leading-none rounded-md transition-colors cursor-pointer ${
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
                  className={`px-1.5 py-1 text-[11px] font-black leading-none rounded-md transition-colors cursor-pointer ${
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
              htmlFor="pos-delivery"
              className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate"
            >
              Delivery (Rs)
            </label>
            <input
              id="pos-delivery"
              type="number"
              min="0"
              value={deliveryInput}
              onChange={(e) => setDeliveryInput(e.target.value)}
              placeholder="0"
              className="w-full h-[52px] min-h-[52px] px-3 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          {/* 3. Cash Received */}
          <div className="min-w-0 flex flex-col">
            <label
              htmlFor="pos-received"
              className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate"
            >
              Cash Received
            </label>
            <input
              id="pos-received"
              type="number"
              min="0"
              value={receivedInput}
              onChange={(e) => setReceivedInput(e.target.value)}
              placeholder="Optional"
              className="w-full h-[52px] min-h-[52px] px-3 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white placeholder-[#a7d8cb]/60 text-sm font-bold outline-none tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>

          {/* 4. Wapsi (Change) */}
          <div className="min-w-0 flex flex-col">
            <span className="block text-[11px] font-bold text-[#a7d8cb] mb-1 leading-tight whitespace-nowrap truncate">
              Wapsi (Change)
            </span>
            <div className="w-full h-[52px] min-h-[52px] px-3 rounded-xl bg-[#06231f] border border-[#0e5a4d] flex items-center justify-end tabular-nums">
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

        <div className="border-t border-dashed border-[#2b7a68] pt-2 space-y-1 text-sm tabular-nums">
          <div className="flex justify-between text-[#a7d8cb]">
            <span>Subtotal</span>
            <span>{formatRs(totals.subtotal)}</span>
          </div>
          {totals.discount > 0 && (
            <div className="flex justify-between text-[#fca5a5]">
              <span>Discount</span>
              <span>-{formatRs(totals.discount)}</span>
            </div>
          )}
          {totals.deliveryFee > 0 && (
            <div className="flex justify-between text-[#a7d8cb]">
              <span>Delivery</span>
              <span>{formatRs(totals.deliveryFee)}</span>
            </div>
          )}
          <div className="flex justify-between text-lg font-black text-white pt-0.5">
            <span>TOTAL (Cash)</span>
            <span className="text-[#fb923c]">{formatRs(totals.total)}</span>
          </div>
        </div>
      </div>

      {/* Part 3: Sticky Footer with 56px Full-Width Bill Button */}
      <div className="sticky bottom-0 z-10 shrink-0 bg-[#08302a] border-t border-[#0e5a4d]/70 px-4 pt-2.5 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          disabled={cart.length === 0 || submitting}
          onClick={handleBill}
          className="w-full h-[56px] min-h-[56px] rounded-2xl font-black text-lg transition-colors bg-[#f97316] hover:bg-[#fb923c] text-white shadow-lg cursor-pointer disabled:bg-[#0b453c] disabled:text-[#a7d8cb]/60 disabled:border disabled:border-[#0e5a4d] disabled:shadow-none disabled:cursor-not-allowed"
        >
          {submitting ? 'Bill Save Ho Raha Hai...' : `Bill — ${formatRs(totals.total)}`}
        </button>
      </div>
    </div>
  );

  return (
    <AdminLayout title="Counter Billing (POS)">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 65% (7 cols): Search + Category Tabs + Items Grid */}
        <div className="min-w-0 lg:col-span-7 xl:col-span-8 space-y-3.5">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div key={idx} className="h-20 bg-[#08302a] rounded-xl animate-pulse" />
              ))}
            </div>
          ) : menuError ? (
            <ErrorState message="Menu load nahi hua" onRetry={() => refetchMenu()} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pb-20 lg:pb-4">
              {displayedProducts.map((prod) => {
                const inCartQty = cart.find((c) => c.key === prod.key)?.qty ?? 0;
                return (
                  <button
                    key={prod.key}
                    type="button"
                    disabled={!prod.isAvailable}
                    onClick={() => addToPosCart(prod)}
                    className={`min-w-0 relative text-left p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer active:scale-95 min-h-[82px] flex flex-col justify-between ${
                      prod.isAvailable
                        ? inCartQty > 0
                          ? 'bg-[#0b453c] border-[#f97316]'
                          : 'bg-[#08302a] border-[#0e5a4d] hover:border-[#fb923c]'
                        : 'bg-[#08302a]/50 border-[#0e5a4d]/40 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    <div className="text-sm font-extrabold text-white leading-snug pr-5 break-words">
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
        </div>

        {/* Right 35% (5 cols): Sticky Desktop / Tablet Landscape Cart Panel */}
        <aside className="hidden lg:flex lg:col-span-5 xl:col-span-4 sticky top-20 bg-[#08302a] border border-[#0e5a4d] rounded-2xl max-h-[min(calc(100dvh-8.5rem),760px)] overflow-hidden flex-col">
          {renderCartContent(false)}
        </aside>
      </div>

      {/* Mobile / Tablet Portrait Sticky Bottom Cart Summary Bar */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 p-3 bg-[#06231f]/95 border-t border-[#0e5a4d]">
          <button
            type="button"
            onClick={() => setMobileCartOpen(true)}
            className="w-full flex items-center justify-between bg-[#f97316] text-white font-black px-5 py-3.5 rounded-2xl shadow-xl cursor-pointer tabular-nums"
          >
            <span className="inline-flex items-center gap-2 text-sm">
              <ShoppingCart className="w-4 h-4" />
              {totalQty} items — {formatRs(totals.total)}
            </span>
            <span className="text-xs bg-white text-[#c2410c] px-3 py-1 rounded-full">Cart / Bill</span>
          </button>
        </div>
      )}

      {/* Mobile / Tablet Portrait Slide-Up Cart Sheet */}
      {mobileCartOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/80 flex items-end justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileCartOpen(false);
          }}
        >
          <div className="w-full max-w-xl max-h-[100dvh] bg-[#08302a] border-t sm:border-x border-[#0e5a4d] rounded-t-3xl flex flex-col overflow-hidden animate-sheet-up">
            {renderCartContent(true)}
          </div>
        </div>
      )}

      {/* Receipt Modal after Bill Save */}
      <ReceiptModal
        order={completedOrder}
        settings={settings}
        onClose={() => setCompletedOrder(null)}
        onNewBill={() => {
          setCompletedOrder(null);
          clearPosCart();
        }}
      />
    </AdminLayout>
  );
}
