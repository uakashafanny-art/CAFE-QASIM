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

  const deliveryFee = items.length > 0 ? settings.delivery_fee : 0;
  const total = subtotal + deliveryFee;
  const belowMinOrder = settings.min_order > 0 && subtotal < settings.min_order;
  const ordersClosed = !settings.online_orders_enabled;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateCheckoutInput({
      customer_name: name,
      customer_phone: phone,
      customer_address: address,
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
      setSubmitError(`Minimum order ${formatRs(settings.min_order)} hona zaroori hai.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await ordersService.placeOnlineOrder({
        customer_name: name.trim(),
        customer_phone: phone.trim(),
        customer_address: address.trim(),
        note: note.trim() || undefined,
        items: items.map((it) => ({
          type: it.type,
          id: it.id,
          qty: it.qty,
        })),
      });
      clearCart();
      showToast(`Order #${res.order_no} place ho gaya!`, 'success');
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
    <div className="min-h-screen bg-[#06231f] text-white pb-16">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} showSectionNav={false} />

      <main className="max-w-[780px] mx-auto px-4 pt-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#a7d8cb] hover:text-[#fb923c] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu par Wapas Jayein
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
          Order <span className="text-[#fb923c]">Checkout</span>
        </h1>
        <p className="text-[#a7d8cb] text-sm mt-1">
          Apna naam, phone aur pata likhein — sirf Cash on Delivery.
        </p>

        {items.length === 0 ? (
          <div className="mt-6 bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-8 text-center">
            <ShoppingBag className="w-10 h-10 text-[#a7d8cb] mx-auto mb-3 opacity-80" />
            <p className="text-lg font-extrabold text-white">Aap ka cart khali hai</p>
            <p className="text-sm text-[#a7d8cb] mt-1">Order dene ke liye pehle menu se kuch add karein.</p>
            <Link
              to="/"
              className="inline-block mt-4 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-sm px-6 py-3 rounded-full"
            >
              Menu Dekhein
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-5 gap-6 mt-5">
            <form onSubmit={handleSubmit} className="md:col-span-3 space-y-4">
              {ordersClosed && (
                <div className="bg-[#ef4444]/15 border border-[#ef4444]/50 rounded-2xl p-4 text-sm text-[#fecaca]">
                  <p className="font-extrabold">Abhi online orders band hain.</p>
                  <a
                    href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 text-white font-bold underline mt-1"
                  >
                    <Phone className="w-4 h-4" /> Seedha call karein: {settings.phone_1}
                  </a>
                </div>
              )}

              {belowMinOrder && (
                <div className="bg-[#eab308]/15 border border-[#eab308]/50 rounded-2xl p-4 text-sm text-[#fef08a]">
                  Minimum order {formatRs(settings.min_order)} zaroori hai. Abhi subtotal {formatRs(subtotal)} hai.
                </div>
              )}

              {submitError && (
                <div
                  role="alert"
                  className="bg-[#ef4444]/20 border border-[#ef4444] rounded-2xl p-3.5 text-sm font-bold text-[#fecaca]"
                >
                  {submitError}
                </div>
              )}

              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 space-y-4">
                <div>
                  <label htmlFor="checkout-name" className="block text-sm font-bold text-[#d7f0e8] mb-1.5">
                    Aap Ka Naam *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Maslan: Ahmed Raza"
                    className="w-full px-4 py-3 rounded-[14px] bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none"
                  />
                  {fieldErrors.customer_name && (
                    <p className="text-xs font-bold text-[#fca5a5] mt-1">{fieldErrors.customer_name}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-phone" className="block text-sm font-bold text-[#d7f0e8] mb-1.5">
                    Mobile Number *
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03001234567"
                    className="w-full px-4 py-3 rounded-[14px] bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none tabular-nums"
                  />
                  {fieldErrors.customer_phone && (
                    <p className="text-xs font-bold text-[#fca5a5] mt-1">{fieldErrors.customer_phone}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-address" className="block text-sm font-bold text-[#d7f0e8] mb-1.5">
                    Mukammal Pata (Address) *
                  </label>
                  <textarea
                    id="checkout-address"
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Ghar number, gali, muhalla / colony, Sadiqabad"
                    className="w-full px-4 py-3 rounded-[14px] bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none"
                  />
                  {fieldErrors.customer_address && (
                    <p className="text-xs font-bold text-[#fca5a5] mt-1">{fieldErrors.customer_address}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="checkout-note" className="block text-sm font-bold text-[#d7f0e8] mb-1.5">
                    Khaas Hidayat (Optional)
                  </label>
                  <input
                    id="checkout-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Maslan: Mirch halki rakhein, raita saath bhejen"
                    className="w-full px-4 py-3 rounded-[14px] bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none"
                  />
                </div>

                <div className="flex items-center gap-3 bg-[#0b453c]/70 border border-[#0e5a4d] rounded-xl p-3.5 text-sm">
                  <Banknote className="w-5 h-5 text-[#22c55e] shrink-0" />
                  <div>
                    <p className="font-extrabold text-white">Payment: Cash on Delivery (COD)</p>
                    <p className="text-xs text-[#a7d8cb]">Order milne par cash ada karein.</p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || ordersClosed || belowMinOrder}
                  className="w-full bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black text-base py-4 rounded-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting ? 'Order Place Ho Raha Hai...' : `Order Place Karein — ${formatRs(total)}`}
                </button>
              </div>
            </form>

            <aside className="md:col-span-2">
              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 sticky top-24">
                <h2 className="font-extrabold text-lg text-white mb-3">Order Summary</h2>
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1 text-sm">
                  {items.map((it) => (
                    <div key={it.key} className="flex justify-between gap-2 text-[#d7f0e8] tabular-nums">
                      <span>
                        {it.name} × {it.qty}
                      </span>
                      <span className="font-bold text-white shrink-0">{formatRs(it.rate * it.qty)}</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-dashed border-[#2b7a68] mt-4 pt-3 space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-[#a7d8cb]">
                    <span>Subtotal</span>
                    <span>{formatRs(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#a7d8cb]">
                    <span>Delivery Fee</span>
                    <span>{deliveryFee === 0 ? 'Free' : formatRs(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between text-lg font-black text-white pt-1.5">
                    <span>Total</span>
                    <span className="text-[#fb923c]">{formatRs(total)}</span>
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
