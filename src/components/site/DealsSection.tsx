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
    <section id="deals" className="pt-[22px] pb-[6px] px-[14px] max-w-[980px] mx-auto scroll-mt-[110px]">
      <h2 className="font-display text-[26px] font-black text-white mb-1">
        Khaas <span className="text-[#fb923c]">Deals</span>
      </h2>
      <p className="text-[#a7d8cb] text-[14px] mb-[14px]">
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
        <div>
          {deals.map((deal) => {
            const unavailable = !deal.is_available;
            return (
              <div
                key={deal.id}
                className={`flex gap-[13px] items-center rounded-[18px] p-3 mb-[13px] bg-[linear-gradient(120deg,#0b453c,#7c2d12)] animate-card-up ${
                  unavailable ? 'opacity-75' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenDeal(deal)}
                  aria-label={`View ${deal.name}`}
                  className="shrink-0 w-24 h-24 rounded-[14px] overflow-hidden cursor-pointer"
                >
                  <FoodImage
                    src={deal.image_url}
                    alt={deal.name}
                    className={`w-24 h-24 object-cover block ${unavailable ? 'grayscale' : ''}`}
                  />
                </button>

                <div className="flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenDeal(deal)}
                    className="text-left w-full cursor-pointer"
                  >
                    <h3 className="text-[18px] font-bold text-white leading-tight">{deal.name}</h3>
                    <p className="text-[#d7f0e8] text-[13px] mt-[3px] mb-2 line-clamp-2">
                      {deal.description}
                    </p>
                  </button>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#fdba74] font-black text-[16px] tabular-nums">
                      {formatRs(deal.price)}
                    </span>
                    <button
                      type="button"
                      disabled={unavailable}
                      onClick={() => onQuickAdd(deal)}
                      aria-label={`Add ${deal.name} to cart`}
                      className="bg-[#f97316] hover:bg-[#fb923c] active:scale-[0.93] disabled:bg-[#0b453c] disabled:opacity-60 text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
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
