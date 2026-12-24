import React, { useEffect, useState } from 'react';
import { ArrowLeft, Banknote, Gift, Loader2, MessageCircle, Phone, ShoppingBag } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { TopBar } from '../../components/site/TopBar';
import { CartDrawer } from '../../components/site/CartDrawer';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { OdometerNumber } from '../../components/ui/OdometerNumber';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { buildWhatsAppOrderUrl, saveLastOrder } from '../../lib/customerHelpers';
import { saveOrderToHistory } from '../../lib/orderHistory';
import { formatRs } from '../../lib/format';
import {
  DEFAULT_LOYALTY_CONFIG,
  calculatePointsEarned,
  calculateRedemptionDiscountRs,
  clampRedeemPoints,
  type LoyaltyLookupResult,
} from '../../lib/loyalty';
import { useMagneticButton } from '../../lib/motion';
import { evaluateOrderCart } from '../../lib/orderRules';
import { isValidPkMobile, validateCheckoutInput } from '../../lib/validators';
import { loyaltyService } from '../../services/loyaltyService';
import { ordersService } from '../../services/ordersService';

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [cartOpen, setCartOpen] = useState(false);
  const [orderType, setOrderType] = useState<'delivery' | 'takeaway' | 'table'>('delivery');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    customer_name?: string;
    customer_phone?: string;
    customer_address?: string;
  }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitMagnetic = useMagneticButton<HTMLButtonElement>(4);

  const [loyaltyLookup, setLoyaltyLookup] = useState<LoyaltyLookupResult | null>(null);
  const [loyaltyChecking, setLoyaltyChecking] = useState(false);
  const [redeemEnabled, setRedeemEnabled] = useState(false);
  const [redeemPointsInput, setRedeemPointsInput] = useState(0);

  const loyaltyConfig = loyaltyLookup?.config ?? DEFAULT_LOYALTY_CONFIG;

  useEffect(() => {
    const cleanPhone = phone.trim();
    if (!isValidPkMobile(cleanPhone)) {
      setLoyaltyLookup(null);
      setRedeemEnabled(false);
      setRedeemPointsInput(0);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoyaltyChecking(true);
      try {
        const res = await loyaltyService.lookupByPhone(cleanPhone, subtotal);
        if (!cancelled) {
          setLoyaltyLookup(res);
          setRedeemPointsInput((prev) =>
            prev > 0 ? Math.min(prev, res.redeemable_points) : res.redeemable_points
          );
          if (res.redeemable_points === 0) setRedeemEnabled(false);
        }
      } catch {
        if (!cancelled) setLoyaltyLookup(null);
      } finally {
        if (!cancelled) setLoyaltyChecking(false);
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [phone, subtotal]);

  const maxRedeemable = loyaltyLookup?.redeemable_points ?? 0;
  const activeRedeemPoints = redeemEnabled
    ? clampRedeemPoints(redeemPointsInput, maxRedeemable, loyaltyConfig)
    : 0;
  const loyaltyDiscount = calculateRedemptionDiscountRs(activeRedeemPoints, loyaltyConfig);

  const orderEval = evaluateOrderCart({
    subtotal,
    hasItems: items.length > 0,
    settings,
    orderType,
    discount: loyaltyDiscount,
  });
  const {
    minOrder,
    appliedDeliveryFee: deliveryFee,
    total,
    belowMinOrder,
    remainingForMin: remaining,
  } = orderEval;
  const estimatedPointsEarned = calculatePointsEarned(Math.max(0, subtotal - loyaltyDiscount), loyaltyConfig);
  const ordersClosed = !settings.online_orders_enabled;

  const whatsappValidation = validateCheckoutInput({
    customer_name: name,
    customer_phone: phone,
    customer_address: orderType === 'takeaway' ? 'Takeaway — Cafe Pickup' : address,
    order_type: orderType,
  });

  useEffect(() => {
    document.title = 'Checkout — Cafe Qasim';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const effectiveAddress =
      orderType === 'takeaway' ? 'Takeaway — Cafe Counter Pickup' : address.trim();

    const validation = validateCheckoutInput({
      customer_name: name,
      customer_phone: phone,
      customer_address: effectiveAddress,
      order_type: orderType,
    });

    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});

    if (ordersClosed) {
      setSubmitError(`Abhi online orders band hain. Seedha call karein: ${settings.phone_1}`);
      return;
    }
    if (belowMinOrder) {
      setSubmitError(`Minimum order ${formatRs(minOrder)} hona zaroori hai. Mazeed ${formatRs(remaining)} ke items add karein.`);
      return;
    }

    const typePrefix =
      orderType === 'takeaway' ? '[TAKEAWAY]' : orderType === 'table' ? '[DINE-IN TABLE]' : '';
    const mergedNote = [typePrefix, note.trim()].filter(Boolean).join(' ') || undefined;

    setSubmitting(true);
    try {
      const res = await ordersService.placeOnlineOrder({
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        customer_address:
          orderType === 'table' ? `Table: ${address.trim()}` : effectiveAddress,
        note: mergedNote,
        loyalty_points_redeemed: activeRedeemPoints > 0 ? activeRedeemPoints : undefined,
        loyalty_discount: loyaltyDiscount > 0 ? loyaltyDiscount : undefined,
        items: items.map((it) => ({
          type: it.type,
          id: it.id,
          qty: it.qty,
        })),
      });
      saveLastOrder(
        items.map((it) => ({
          type: it.type,
          id: it.id,
          qty: it.qty,
        }))
      );
      const historyEntry = {
        orderNo: res.order_no,
        createdAt: new Date().toISOString(),
        orderType,
        phone: phone.trim(),
        total: res.total,
        customerName: name.trim(),
        customerAddress: orderType === 'table' ? `Table: ${address.trim()}` : effectiveAddress,
        subtotal,
        deliveryFee,
        discount: loyaltyDiscount,
        loyaltyPointsRedeemed: activeRedeemPoints > 0 ? activeRedeemPoints : undefined,
        paymentMethod: 'cash',
        status: 'new' as const,
        items: items.map((it) => ({
          type: it.type,
          id: it.id,
          name: it.name,
          qty: it.qty,
          rate: it.rate,
        })),
      };
      saveOrderToHistory(historyEntry);
      clearCart();
      showToast(`Order #${res.order_no} cafe ko bhej diya gaya!`, 'success');
      navigate(`/order-success/${res.order_no}`, {
        state: {
          total: res.total,
          phone: phone.trim(),
          loyaltyDiscount,
          pointsRedeemed: activeRedeemPoints,
          estimatedPointsEarned,
          orderEntry: {
            id: `ord-${res.order_no}`,
            ...historyEntry,
          },
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Order submit nahi ho saka.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-12 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} />

      <main className="max-w-[900px] mx-auto px-4 pt-6">
        <Link
          to="/cart"
          className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Cart par Wapas Jayein
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
          {orderType === 'takeaway' ? (
            <>
              Checkout — <span className="text-[var(--accent-light)]">Takeaway Pickup</span>
            </>
          ) : orderType === 'table' ? (
            <>
              Checkout — <span className="text-[var(--accent-light)]">Table Order</span>
            </>
          ) : (
            <>
              Checkout — <span className="text-[var(--accent-light)]">Home Delivery</span>
            </>
          )}
        </h1>
        <p className="text-[var(--muted)] text-sm mt-1">
          {orderType === 'takeaway'
            ? `Min Order ${formatRs(minOrder)} • Counter pickup (${orderEval.deliveryAreaLabel}) • Cash on Pickup.`
            : orderType === 'table'
              ? `Min Order ${formatRs(minOrder)} • Table par taza serve • Cash payment.`
              : `Min Order ${formatRs(minOrder)} • Delivery Fee: ${orderEval.deliveryFeeLabel} • ${orderEval.deliveryTimeLabel} (${orderEval.deliveryAreaLabel}) • Cash on Delivery.`}
        </p>

        {items.length === 0 ? (
          <div className="mt-6 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-8 text-center">
            <ShoppingBag className="w-10 h-10 text-[var(--muted)] mx-auto mb-3 opacity-80" />
            <p className="text-lg font-extrabold text-[var(--text)]">Aap ka cart khali hai</p>
            <p className="text-sm text-[var(--muted)] mt-1">Order dene ke liye pehle menu se kuch add karein.</p>
            <Link
              to="/menu"
              className="inline-block mt-4 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-6 py-3 rounded-full"
            >
              Menu Dekhein
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-5 gap-6 mt-5">
            <form onSubmit={handleSubmit} className="md:col-span-3 space-y-4">
              {ordersClosed && (
                <div className="bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-2xl p-4 text-sm text-[var(--danger-text)]">
                  <p className="font-extrabold">Abhi online orders band hain.</p>
                  <a
                    href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 text-[var(--text)] font-bold underline mt-1"
                  >
                    <Phone className="w-4 h-4" /> Seedha call karein: {settings.phone_1}
                  </a>
                </div>
              )}

              {belowMinOrder && (
                <div className="bg-[var(--warning-soft)] border border-[var(--warning-border)] rounded-2xl p-4 text-sm text-[var(--warning-text)] space-y-2">
                  <div className="flex items-center justify-between font-bold tabular-nums">
                    <span>Minimum order {formatRs(minOrder)} hai, {formatRs(remaining)} aur add karein.</span>
                    <span>{orderEval.progressPct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--skeleton-bg)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--warning)] transition-transform duration-300 origin-left"
                      style={{ transform: `scaleX(${orderEval.progressPct / 100})` }}
                    />
                  </div>
                  <p className="text-xs text-[var(--muted)] font-medium">
                    Abhi subtotal {formatRs(subtotal)} hai. COD ya WhatsApp dono ke liye kam az kam {formatRs(minOrder)} zaroori hai.
                  </p>
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-2xl p-3.5 text-sm font-bold text-[var(--danger-text)]"
                >
                  {submitError}
                </div>
              )}

              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-4">
                <div>
                  <span className="block text-sm font-bold text-[var(--soft)] mb-1.5">Order Type</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        ['delivery', 'Delivery'],
                        ['takeaway', 'Takeaway'],
                        ['table', 'Table'],
                      ] as const
                    ).map(([typeKey, label]) => (
                      <button
                        key={typeKey}
                        type="button"
                        onClick={() => setOrderType(typeKey)}
                        className={`cq-btn-squash min-h-[44px] py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition-colors ${
                          orderType === typeKey
                            ? 'bg-[var(--accent-strong)] text-white border-[var(--accent-strong)]'
                            : 'bg-[var(--input-bg)] text-[var(--soft)] border-[var(--border)]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="checkout-name" className="block text-sm font-bold text-[var(--soft)] mb-1.5">
                    Aap Ka Naam *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Maslan: Ahmed Raza"
                    className="w-full px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none"
                  />
                  {fieldErrors.customer_name && (
                    <p className="text-xs font-bold text-[var(--danger-text)] mt-1">{fieldErrors.customer_name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-sm font-bold text-[var(--soft)] mb-1.5">
                    Asal Mobile Number (03xx xxxxxxx) *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03xx xxxxxxx"
                    className="w-full px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none tabular-nums"
                  />
                  {fieldErrors.customer_phone && (
                    <p className="text-xs font-bold text-[var(--danger-text)] mt-1">{fieldErrors.customer_phone}</p>
                  )}

                  {/* Loyalty Points Inline Card */}
                  {loyaltyConfig.loyalty_enabled && (
                    <div className="mt-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 font-extrabold text-[var(--text)]">
                          <Gift className="w-4 h-4 text-[var(--accent-strong)] shrink-0" />
                          <span>Loyalty Rewards</span>
                        </div>
                        {loyaltyChecking ? (
                          <span className="text-[var(--muted)] font-bold">Checking...</span>
                        ) : loyaltyLookup?.account ? (
                          <span className="font-black text-[var(--price)] tabular-nums">
                            {loyaltyLookup.account.points_balance} pts ({formatRs(loyaltyLookup.balance_value_rs)})
                          </span>
                        ) : isValidPkMobile(phone.trim()) ? (
                          <span className="text-[var(--muted)] font-bold tabular-nums">
                            0 pts — +{estimatedPointsEarned} pts milenge!
                          </span>
                        ) : (
                          <span className="text-[var(--muted)] font-bold">
                            Number likhein — points dekhein
                          </span>
                        )}
                      </div>

                      {loyaltyLookup && maxRedeemable > 0 && (
                        <div className="mt-2.5 pt-2.5 border-t border-[var(--border)] space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[var(--soft)] font-bold tabular-nums">
                              Max redeem: <b className="text-[var(--text)]">{maxRedeemable} pts</b> ={' '}
                              <b className="text-[var(--success-text)]">{formatRs(loyaltyLookup.max_discount_rs)} off</b>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                if (!redeemEnabled) {
                                  setRedeemPointsInput(maxRedeemable);
                                  setRedeemEnabled(true);
                                } else {
                                  setRedeemEnabled(false);
                                }
                              }}
                              className={`cq-btn-squash min-h-[44px] px-3.5 py-2 rounded-full text-xs font-black cursor-pointer transition-colors ${
                                redeemEnabled
                                  ? 'bg-[var(--success)] text-[var(--success-fg)]'
                                  : 'bg-[var(--accent-strong)] text-white'
                              }`}
                            >
                              {redeemEnabled ? 'Applied ✓' : 'Redeem Points'}
                            </button>
                          </div>

                          {redeemEnabled && maxRedeemable > loyaltyConfig.loyalty_min_redeem_points && (
                            <div className="space-y-1">
                              <input
                                type="range"
                                aria-label="Loyalty points to redeem"
                                min={loyaltyConfig.loyalty_min_redeem_points}
                                max={maxRedeemable}
                                step={1}
                                value={activeRedeemPoints || maxRedeemable}
                                onChange={(e) => setRedeemPointsInput(Number(e.target.value))}
                                className="w-full accent-[var(--accent-strong)]"
                              />
                              <div className="flex justify-between text-[11px] font-bold text-[var(--muted)] tabular-nums">
                                <span>{loyaltyConfig.loyalty_min_redeem_points} pts</span>
                                <span className="text-[var(--success-text)]">
                                  Using {activeRedeemPoints} pts (−{formatRs(loyaltyDiscount)})
                                </span>
                                <span>{maxRedeemable} pts</span>
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {loyaltyLookup && maxRedeemable === 0 && (
                        <p className="text-[11px] text-[var(--muted)] mt-1.5 tabular-nums">
                          Is order ke delivery hone par <b className="text-[var(--price)]">+{estimatedPointsEarned} pts</b> jama honge (min {loyaltyConfig.loyalty_min_redeem_points} pts se discount redeem hota hai).
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {orderType !== 'takeaway' && (
                  <div>
                    <label htmlFor="checkout-address" className="block text-sm font-bold text-[var(--soft)] mb-1.5">
                      {orderType === 'table' ? 'Table Number *' : 'Mukammal Pata (Address) *'}
                    </label>
                    {orderType === 'table' ? (
                      <input
                        id="checkout-address"
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Maslan: Table 4"
                        className="w-full px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none"
                      />
                    ) : (
                      <textarea
                        id="checkout-address"
                        rows={3}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Ghar number, gali, muhalla / colony, Sadiqabad"
                        className="w-full px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none"
                      />
                    )}
                    {fieldErrors.customer_address && (
                      <p className="text-xs font-bold text-[var(--danger-text)] mt-1">{fieldErrors.customer_address}</p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="checkout-note" className="block text-sm font-bold text-[var(--soft)] mb-1.5">
                    Khaas Hidayat (Optional)
                  </label>
                  <input
                    id="checkout-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Maslan: kam mirch, raita saath bhejen"
                    className="w-full px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl p-3.5 text-sm">
                  <Banknote className="w-5 h-5 text-[var(--success)] shrink-0" />
                  <div>
                    <p className="font-extrabold text-[var(--text)]">
                      {orderType === 'takeaway'
                        ? 'Adaigi: Cash on Counter Pickup'
                        : orderType === 'table'
                          ? 'Adaigi: Cash on Table'
                          : 'Adaigi: Cash on Delivery (COD)'}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {orderType === 'takeaway'
                        ? 'Counter par parcel lene par cash ada karein.'
                        : orderType === 'table'
                          ? 'Khane ke baad counter ya table par cash ada karein.'
                          : 'Order ghar milne par rider ko cash ada karein.'}
                    </p>
                  </div>
                </div>

                <button
                  ref={submitMagnetic.ref}
                  type="submit"
                  disabled={submitting || ordersClosed || belowMinOrder}
                  onPointerMove={submitMagnetic.onPointerMove}
                  onPointerLeave={submitMagnetic.onPointerLeave}
                  className="cq-btn-squash relative overflow-hidden w-full min-h-[52px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-60 text-white font-black text-base py-4 px-4 rounded-[15px] transition-[transform,background-color] duration-200 cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                      <span>Order Bheja Ja Raha Hai...</span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-1 bg-white/30 overflow-hidden"
                      >
                        <span className="block h-full w-full cq-shimmer opacity-80" />
                      </span>
                    </>
                  ) : belowMinOrder ? (
                    `Minimum Order ${formatRs(minOrder)} Zaroori Hai`
                  ) : (
                    <span className="inline-flex items-center justify-center gap-1.5 flex-wrap">
                      <span>
                        {orderType === 'takeaway'
                          ? 'Order Place Karein (Cash on Pickup) —'
                          : orderType === 'table'
                            ? 'Order Place Karein (Table Cash) —'
                            : 'Order Place Karein (Cash on Delivery) —'}
                      </span>
                      <OdometerNumber value={total} prefix="Rs " />
                    </span>
                  )}
                </button>

                {belowMinOrder || !whatsappValidation.valid ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (!whatsappValidation.valid) {
                        setFieldErrors(whatsappValidation.errors);
                        showToast('WhatsApp order ke liye naam, valid mobile aur address/table number mukammal karein.', 'error');
                        return;
                      }
                      showToast(
                        `Minimum order ${formatRs(minOrder)} hai, ${formatRs(remaining)} aur add karein.`,
                        'error'
                      );
                    }}
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] opacity-55 border-2 border-[var(--border)] text-[var(--muted)] font-black text-[15px] py-3.5 px-4 rounded-[15px] cursor-not-allowed transition-colors"
                    aria-disabled="true"
                    title={`Minimum order ${formatRs(minOrder)} hai, ${formatRs(remaining)} aur add karein.`}
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{!whatsappValidation.valid ? 'WhatsApp Order — Details Required' : `WhatsApp Order (Min ${formatRs(minOrder)})`}</span>
                  </button>
                ) : (
                  <a
                    href={buildWhatsAppOrderUrl({
                      phone: settings.phone_1,
                      cafeName: settings.cafe_name,
                      items: items.map((i) => ({ name: i.name, qty: i.qty, rate: i.rate })),
                      subtotal,
                      deliveryFee,
                      deliveryFeeLabel: orderEval.appliedDeliveryFeeLabel,
                      discount: loyaltyDiscount,
                      total,
                      orderType:
                        orderType === 'takeaway'
                          ? 'Takeaway'
                          : orderType === 'table'
                            ? 'Dine-in Table'
                            : 'Delivery',
                      customerName: name.trim(),
                      customerPhone: phone.trim(),
                      customerAddress:
                        orderType === 'takeaway' ? 'Takeaway — Cafe Pickup' : address.trim(),
                      note,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] hover:opacity-90 border-2 border-[var(--success-border)] text-[var(--success-text)] font-black text-[15px] py-3.5 px-4 rounded-[15px] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>WhatsApp par Order Karein</span>
                  </a>
                )}
              </div>
            </form>

            <aside className="md:col-span-2">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 sticky top-36">
                <h2 className="font-extrabold text-lg text-[var(--text)] mb-3">Order Ka Khulasa</h2>
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1 text-sm">
                  {items.map((it) => (
                    <div key={it.key} className="flex justify-between gap-2 text-[var(--soft)] tabular-nums">
                      <span>
                        {it.name} × {it.qty}
                      </span>
                      <span className="font-bold text-[var(--text)] shrink-0">{formatRs(it.rate * it.qty)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-dashed border-[var(--dashed-border)] mt-4 pt-3 space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Subtotal</span>
                    <OdometerNumber value={subtotal} prefix="Rs " />
                  </div>
                  {loyaltyDiscount > 0 && (
                    <div className="flex justify-between font-bold text-[var(--success-text)]">
                      <span>Loyalty Discount ({activeRedeemPoints} pts)</span>
                      <OdometerNumber value={loyaltyDiscount} prefix="-Rs " />
                    </div>
                  )}
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Delivery Fee</span>
                    <span>{orderEval.appliedDeliveryFeeLabel}</span>
                  </div>
                  <div className="flex justify-between text-lg font-black text-[var(--text)] pt-1.5">
                    <span>Total</span>
                    <span className="text-[var(--price)]">
                      <OdometerNumber value={total} prefix="Rs " />
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted)] leading-snug pt-0.5">
                    {orderType !== 'delivery'
                      ? `${orderType === 'takeaway' ? 'Takeaway pickup' : 'Table order'} par delivery fee Rs 0 hai.`
                      : orderEval.isDeliveryFreeOrConfirm
                        ? 'Delivery fee: Free / Confirm on Call (distance ke mutabiq call par confirm hogi).'
                        : `Final total mein ${formatRs(deliveryFee)} delivery fee shamil hai.`}
                  </p>
                  {loyaltyConfig.loyalty_enabled && estimatedPointsEarned > 0 && (
                    <div className="mt-2 pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs font-bold text-[var(--accent-strong)]">
                      <span className="inline-flex items-center gap-1">
                        <Gift className="w-3.5 h-3.5" />
                        <span>Points milenge</span>
                      </span>
                      <span>+{estimatedPointsEarned} pts</span>
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <SiteFooter settings={settings} />
      <MobileBottomNav />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
