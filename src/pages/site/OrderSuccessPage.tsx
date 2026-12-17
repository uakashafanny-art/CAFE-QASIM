import { CheckCircle2, Phone, Search } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { formatRs } from '../../lib/format';

export default function OrderSuccessPage() {
  const { orderNo } = useParams<{ orderNo: string }>();
  const location = useLocation();
  const state = (location.state as { total?: number; phone?: string } | null) ?? null;
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  return (
    <div className="min-h-screen bg-[#06231f] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#08302a] border border-[#0e5a4d] rounded-3xl p-6 sm:p-8 text-center shadow-2xl">
        <div className="w-16 h-16 rounded-full bg-[#22c55e]/20 text-[#22c55e] flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
          Shukriya! Order Confirm Ho Gaya
        </h1>
        <p className="text-[#d7f0e8] text-sm sm:text-base mt-2 leading-relaxed">
          Aap ka order number <span className="font-black text-[#fb923c] font-mono-num">#{orderNo}</span> hai.
          Hum aap se jald rabta karenge.
        </p>

        {state?.total !== undefined && (
          <div className="mt-4 bg-[#0b453c] rounded-2xl py-3 px-4 inline-block tabular-nums">
            <span className="text-xs text-[#a7d8cb] block">Cash on Delivery Total</span>
            <span className="text-xl font-black text-[#fb923c]">{formatRs(state.total)}</span>
          </div>
        )}

        <div className="mt-6 space-y-3">
          <Link
            to={`/track?orderNo=${encodeURIComponent(orderNo ?? '')}${
              state?.phone ? `&phone=${encodeURIComponent(state.phone)}` : ''
            }`}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] text-white font-black py-3.5 px-5 rounded-full text-sm transition-colors"
          >
            <Search className="w-4 h-4" />
            Order Track Karein
          </Link>

          <a
            href={`tel:${settings.phone_1.replace(/\s+/g, '')}`}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold py-3.5 px-5 rounded-full text-sm transition-colors"
          >
            <Phone className="w-4 h-4 text-[#fb923c]" />
            Cafe Phone: {settings.phone_1}
          </a>

          <Link
            to="/"
            className="block text-sm font-bold text-[#a7d8cb] hover:text-white pt-2 underline underline-offset-4"
          >
            Menu par Wapas Jayein
          </Link>
        </div>
      </div>
    </div>
  );
}
