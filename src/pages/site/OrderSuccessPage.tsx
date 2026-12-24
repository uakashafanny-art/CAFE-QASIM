import { useEffect, useMemo, useState } from 'react';
import { Phone, Printer, Search } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { formatRs } from '../../lib/format';
import {
  loadOrderHistory,
  orderHistoryEntryToOrder,
  type OrderHistoryEntry,
} from '../../lib/orderHistory';

export default function OrderSuccessPage() {
  const { orderNo } = useParams<{ orderNo: string }>();
  const location = useLocation();
  const state = (location.state as {
    total?: number;
    phone?: string;
    loyaltyDiscount?: number;
    pointsRedeemed?: number;
    estimatedPointsEarned?: number;
    orderEntry?: OrderHistoryEntry;
  } | null) ?? null;
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;
  const [receiptOpen, setReceiptOpen] = useState(false);

  useEffect(() => {
    document.title = orderNo
      ? `Order #${orderNo} Kamyab — Cafe Qasim`
      : 'Order Kamyab — Cafe Qasim';
  }, [orderNo]);

  const printableOrder = useMemo(() => {
    if (state?.orderEntry) {
      return orderHistoryEntryToOrder(state.orderEntry);
    }
    const parsedNo = Number((orderNo ?? '').replace(/[^0-9]/g, ''));
    if (parsedNo > 0) {
      const fromHistory = loadOrderHistory().find((e) => e.orderNo === parsedNo);
      if (fromHistory) return orderHistoryEntryToOrder(fromHistory);
    }
    return null;
  }, [state?.orderEntry, orderNo]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4 pb-24 sm:p-4 transition-colors">
      <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 text-center shadow-2xl cq-handoff-in">
        <div
          className="w-16 h-16 rounded-full bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center mx-auto mb-4"
          data-testid="success-checkmark"
        >
          <svg
            viewBox="0 0 52 52"
            className="w-11 h-11"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="26"
              cy="26"
              r="22"
              stroke="currentColor"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="cq-circle-draw"
            />
            <path
              d="M15.5 26.8 L22.5 33.8 L36.5 19.2"
              stroke="currentColor"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="cq-check-draw"
            />
          </svg>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
          Order Mil Gaya, Cafe Confirm Karega
        </h1>
        <p className="text-[var(--soft)] text-sm sm:text-base mt-2 leading-relaxed">
          Shukriya! Aap ka order number <span className="font-black text-[var(--price)] font-mono-num">#{orderNo}</span>{' '}
          hamare paas pahunch gaya hai. Cafe jald confirm karke tayyari shuru karega.
        </p>

        {state?.total !== undefined && (
          <div className="mt-4 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl py-3 px-4 inline-block tabular-nums">
            <span className="text-xs text-[var(--muted)] block">Cash on Delivery Total</span>
            <span className="text-xl font-black text-[var(--price)]">{formatRs(state.total)}</span>
          </div>
        )}

        {((state?.loyaltyDiscount ?? 0) > 0 || (state?.estimatedPointsEarned ?? 0) > 0) && (
          <div className="mt-3 rounded-2xl bg-[var(--success-soft)] border border-[var(--success-border)] px-4 py-2.5 text-xs font-bold text-[var(--success-text)] space-y-0.5 tabular-nums">
            {(state?.loyaltyDiscount ?? 0) > 0 && (
              <div>
                Loyalty Discount applied: -{formatRs(state?.loyaltyDiscount ?? 0)} ({state?.pointsRedeemed} pts used)
              </div>
            )}
            {(state?.estimatedPointsEarned ?? 0) > 0 && (
              <div>
                Delivery ke baad +{state?.estimatedPointsEarned} loyalty points aap ke number par jama honge!
              </div>
            )}
          </div>
        )}

        <div className="mt-6 space-y-3">
          <Link
            to={`/track?orderNo=${encodeURIComponent(orderNo ?? '')}${
              state?.phone ? `&phone=${encodeURIComponent(state.phone)}` : ''
            }`}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black py-3.5 px-5 rounded-full text-sm transition-colors"
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            Order Track Karein
          </Link>

          {printableOrder && (
            <button
              type="button"
              onClick={() => setReceiptOpen(true)}
              data-testid="success-print-receipt-btn"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] hover:opacity-90 border border-[var(--accent)]/40 text-[var(--price)] font-black py-3.5 px-5 rounded-full text-sm cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              Receipt Print Karein
            </button>
          )}

          {state?.phone && (
            <Link
              to={`/rewards?phone=${encodeURIComponent(state.phone)}`}
              className="block text-xs font-extrabold text-[var(--price)] hover:underline"
            >
              Apne Loyalty Points Dekhein →
            </Link>
          )}

          <Link
            to="/orders"
            className="block text-xs font-extrabold text-[var(--soft)] hover:text-[var(--accent-strong)] hover:underline"
          >
            Order History Dekhein →
          </Link>

          <a
            href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] hover:opacity-90 border border-[var(--border)] text-[var(--text)] font-bold py-3.5 px-5 rounded-full text-sm transition-colors"
          >
            <Phone className="w-4 h-4 text-[var(--accent-strong)]" aria-hidden="true" />
            Call karein: {settings.phone_1}
          </a>

          <Link
            to="/menu"
            className="block text-sm font-bold text-[var(--muted)] hover:text-[var(--text)] pt-2 underline underline-offset-4"
          >
            Menu par Wapas Jayein
          </Link>
        </div>
      </div>

      <MobileBottomNav />

      <ReceiptModal
        order={receiptOpen ? printableOrder : null}
        settings={settings}
        mode="customer"
        title={`Order #${orderNo} Receipt`}
        onClose={() => setReceiptOpen(false)}
      />
    </div>
  );
}
