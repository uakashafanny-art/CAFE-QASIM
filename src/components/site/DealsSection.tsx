import { formatRs } from '../../lib/format';
import type { Deal } from '../../types/db';
import { ErrorState, SkeletonCard } from '../ui/Primitives';
import { FoodImage } from './FoodImage';

interface DealsSectionProps {
  deals: Deal[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenDeal: (deal: Deal) => void;
  onQuickAdd: (deal: Deal) => void;
}

export function DealsSection({
  deals,
  loading,
  error,
  onRetry,
  onOpenDeal,
  onQuickAdd,
}: DealsSectionProps) {
  if (!loading && !error && deals.length === 0) {
    return null;
  }

  return (
    <section id="deals" className="pt-7 pb-2 px-3.5 max-w-[980px] mx-auto scroll-mt-28">
      <h2 className="font-display text-2xl sm:text-[26px] font-black text-white">
        Khaas <span className="text-[#fb923c]">Deals</span>
      </h2>
      <p className="text-[#a7d8cb] text-sm mt-1 mb-3.5">
        Deal par tap karein ya seedha cart mein add karein.
      </p>

      {loading ? (
        <div className="grid sm:grid-cols-2 gap-3.5">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <div className="space-y-3">
          {deals.map((deal) => {
            const unavailable = !deal.is_available;
            return (
              <div
                key={deal.id}
                className={`flex gap-3.5 items-center rounded-[18px] p-3 border border-[#0e5a4d]/60 bg-gradient-to-r from-[#0b453c] to-[#7c2d12]/80 ${
                  unavailable ? 'opacity-75' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenDeal(deal)}
                  className="shrink-0 w-24 h-24 rounded-[14px] overflow-hidden cursor-pointer"
                >
                  <FoodImage
                    src={deal.image_url}
                    alt={deal.name}
                    className={`w-full h-full object-cover ${unavailable ? 'grayscale' : ''}`}
                  />
                </button>

                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenDeal(deal)}
                    className="text-left w-full cursor-pointer"
                  >
                    <h3 className="text-lg font-black text-white leading-tight">{deal.name}</h3>
                    <p className="text-[#d7f0e8] text-xs sm:text-sm mt-1 line-clamp-2">
                      {deal.description}
                    </p>
                  </button>

                  <div className="flex items-center justify-between gap-2 mt-2.5">
                    <span className="text-[#fb923c] font-black text-lg tabular-nums">
                      {formatRs(deal.price)}
                    </span>
                    <button
                      type="button"
                      disabled={unavailable}
                      onClick={() => onQuickAdd(deal)}
                      aria-label={`Add ${deal.name} to cart`}
                      className="bg-[#f97316] hover:bg-[#fb923c] disabled:bg-[#0b453c] disabled:opacity-60 text-white font-black px-4 py-2 rounded-[11px] text-sm cursor-pointer disabled:cursor-not-allowed whitespace-nowrap min-h-[40px]"
                    >
                      {unavailable ? 'Khatam' : '+ Add'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
