import React, { useState } from 'react';
import { ArrowLeft, Banknote, Phone, ShoppingBag } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { TopBar } from '../../components/site/TopBar';
import { CartDrawer } from '../../components/site/CartDrawer';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { formatRs } from '../../lib/format';
import { validateCheckoutInput } from '../../lib/validators';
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

  const minOrder = settings.min_order > 0 ? settings.min_order : 200;
  const deliveryFee = items.length > 0 && orderType === 'delivery' ? settings.delivery_fee : 0;
  const total = subtotal + deliveryFee;
  const belowMinOrder = subtotal < minOrder;
  const remaining = Math.max(0, minOrder - subtotal);
  const ordersClosed = !settings.online_orders_enabled;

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
        items: items.map((it) => ({
          type: it.type,
          id: it.id,
          qty: it.qty,
        })),
      });
      clearCart();
      showToast(`Order #${res.order_no} cafe ko bhej diya gaya!`, 'success');
      navigate(`/order-success/${res.order_no}`, {
        state: { total: res.total, phone: phone.trim() },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Order submit nahi ho saka.';
      setSubmitError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-16 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} showSectionNav={false} />

      <main className="max-w-[900px] mx-auto px-4 pt-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu par Wapas Jayein
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
          Order <span className="text-[var(--accent-light)]">Checkout</span>
        </h1>
        <p className="text-[var(--muted)] text-sm mt-1">
          Min Order {formatRs(minOrder)} • Delivery 30–45 min (Sadiqabad) • Sirf Cash on Delivery.
        </p>

        {items.length === 0 ? (
          <div className="mt-6 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-8 text-center">
            <ShoppingBag className="w-10 h-10 text-[var(--muted)] mx-auto mb-3 opacity-80" />
            <p className="text-lg font-extrabold text-[var(--text)]">Aap ka cart khali hai</p>
            <p className="text-sm text-[var(--muted)] mt-1">Order dene ke liye pehle menu se kuch add karein.</p>
            <Link
              to="/"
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
                <div className="bg-[var(--warning-soft)] border border-[var(--warning-border)] rounded-2xl p-4 text-sm text-[var(--warning-text)] font-bold">
                  Minimum order {formatRs(minOrder)} zaroori hai. Abhi subtotal {formatRs(subtotal)} hai — mazeed {formatRs(remaining)} ke items add karein.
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
                        className={`py-2.5 rounded-xl text-xs sm:text-sm font-extrabold border cursor-pointer transition-colors ${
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
                    <p className="font-extrabold text-[var(--text)]">Payment: Cash on Delivery (COD)</p>
                    <p className="text-xs text-[var(--muted)]">Order milne par cash ada karein.</p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || ordersClosed || belowMinOrder}
                  className="w-full bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-base py-4 rounded-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting
                    ? 'Order Bheja Ja Raha Hai...'
                    : belowMinOrder
                      ? `Min Order ${formatRs(minOrder)} Zaroori Hai`
                      : `Order Place Karein — ${formatRs(total)}`}
                </button>
              </div>
            </form>

            <aside className="md:col-span-2">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 sticky top-24">
                <h2 className="font-extrabold text-lg text-[var(--text)] mb-3">Order Summary</h2>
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
                    <span>{formatRs(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Delivery Fee</span>
                    <span>{deliveryFee === 0 ? 'Free' : formatRs(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-black text-[var(--text)] pt-1.5">
                    <span>Total</span>
                    <span className="text-[var(--price)]">{formatRs(total)}</span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
