import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { TopBar } from '../../components/site/TopBar';
import { CartDrawer } from '../../components/site/CartDrawer';
import { StatusBadge } from '../../components/ui/Primitives';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { formatPktDateTime, formatRs } from '../../lib/format';
import { ordersService } from '../../services/ordersService';
import type { OrderStatus, TrackOrderResponse } from '../../types/db';

const TRACK_STEPS: Array<{ key: OrderStatus; label: string }> = [
  { key: 'new', label: 'Order Received' },
  { key: 'preparing', label: 'Kitchen Mein Tayyar Ho Raha Hai' },
  { key: 'ready', label: 'Order Tayyar Hai' },
  { key: 'out_for_delivery', label: 'Delivery Boy Nikal Chuka Hai' },
  { key: 'delivered', label: 'Order Pahunch Gaya' },
];

export default function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  const [cartOpen, setCartOpen] = useState(false);
  const [orderNo, setOrderNo] = useState(searchParams.get('orderNo') ?? '');
  const [phone, setPhone] = useState(searchParams.get('phone') ?? '');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TrackOrderResponse | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runLookup = async (ord: string, ph: string) => {
    const num = Number(ord.trim());
    if (!num || !ph.trim()) {
      setError('Order number aur phone number dono likhein.');
      return;
    }
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const data = await ordersService.trackOrder(num, ph.trim());
      if (!data) {
        setResult(null);
        setNotFound(true);
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Order check karne mein masla aaya.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qOrd = searchParams.get('orderNo');
    const qPh = searchParams.get('phone');
    if (qOrd && qPh) {
      runLookup(qOrd, qPh);
    }
  }, [searchParams]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runLookup(orderNo, phone);
  };

  const currentIdx = result ? TRACK_STEPS.findIndex((s) => s.key === result.status) : -1;

  return (
    <div className="min-h-screen bg-[#06231f] text-white pb-16">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} showSectionNav={false} />

      <main className="max-w-[620px] mx-auto px-4 pt-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#a7d8cb] hover:text-[#fb923c] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu par Wapas Jayein
        </Link>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
          Order <span className="text-[#fb923c]">Track Karein</span>
        </h1>
        <p className="text-[#a7d8cb] text-sm mt-1">
          Apna order number aur mobile number daal kar taza status dekhein.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-5 bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 space-y-4"
        >
          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="track-order-no" className="block text-sm font-bold text-[#d7f0e8] mb-1.5">
                Order Number
              </label>
              <input
                id="track-order-no"
                type="number"
                value={orderNo}
                onChange={(e) => setOrderNo(e.target.value)}
                placeholder="Maslan: 1003"
                className="w-full px-4 py-3 rounded-[14px] bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="track-phone" className="block text-sm font-bold text-[#d7f0e8] mb-1.5">
                Mobile Number
              </label>
              <input
                id="track-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="03001234567"
                className="w-full px-4 py-3 rounded-[14px] bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none tabular-nums"
              />
            </div>
          </div>

          {error && <p className="text-xs font-bold text-[#fca5a5]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black py-3.5 rounded-[14px] text-sm cursor-pointer"
          >
            <Search className="w-4 h-4" />
            {loading ? 'Check Ho Raha Hai...' : 'Status Dekhein'}
          </button>
        </form>

        {notFound && (
          <div className="mt-5 bg-[#08302a] border border-[#ef4444]/40 rounded-2xl p-6 text-center">
            <p className="font-bold text-white">Order nahi mila</p>
            <p className="text-sm text-[#a7d8cb] mt-1">
              Order number aur phone number dobara check karein.
            </p>
          </div>
        )}

        {result && (
          <div className="mt-5 bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between gap-3 border-b border-[#0e5a4d] pb-3">
              <div>
                <div className="text-lg font-black text-white font-mono-num">
                  Order #{result.order_no ?? orderNo.trim()}
                </div>
                <div className="text-xs text-[#a7d8cb]">{formatPktDateTime(result.created_at)}</div>
              </div>
              <StatusBadge status={result.status} />
            </div>

            {result.status === 'cancelled' ? (
              <div className="flex items-center gap-3 bg-[#ef4444]/15 border border-[#ef4444]/40 rounded-xl p-4 text-sm text-[#fecaca]">
                <XCircle className="w-5 h-5 text-[#ef4444] shrink-0" />
                <span>Ye order cancel ho chuka hai. Mazeed maloomat ke liye {settings.phone_1} par call karein.</span>
              </div>
            ) : (
              <ol className="space-y-3">
                {TRACK_STEPS.map((step, idx) => {
                  const done = currentIdx >= idx;
                  return (
                    <li key={step.key} className="flex items-center gap-3">
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#22c55e] shrink-0" />
                      ) : (
                        <Clock className="w-5 h-5 text-[#a7d8cb]/40 shrink-0" />
                      )}
                      <span className={`text-sm font-bold ${done ? 'text-white' : 'text-[#a7d8cb]/50'}`}>
                        {step.label}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="border-t border-dashed border-[#2b7a68] pt-3 space-y-2 text-sm tabular-nums">
              {(result.items ?? []).map((it, idx) => (
                <div key={idx} className="flex justify-between text-[#d7f0e8]">
                  <span>
                    {it.name} × {it.qty}
                  </span>
                  {typeof it.line_total === 'number' && (
                    <span className="font-bold text-white">{formatRs(it.line_total)}</span>
                  )}
                </div>
              ))}
              {(result.delivery_fee ?? 0) > 0 && (
                <div className="flex justify-between text-[#a7d8cb]">
                  <span>Delivery Fee</span>
                  <span>{formatRs(result.delivery_fee)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-black text-white pt-1.5">
                <span>Total (COD)</span>
                <span className="text-[#fb923c]">{formatRs(result.total)}</span>
              </div>
            </div>
          </div>
        )}
      </main>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
