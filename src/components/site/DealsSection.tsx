import { useEffect } from 'react';
import { resolveDealImage } from '../../data/seedData';
import { formatRs } from '../../lib/format';
import { useCardTilt } from '../../lib/motion';
import type { Deal, Settings } from '../../types/db';
import { ActionProgressButton } from '../ui/ActionProgressButton';
import { ErrorState, SkeletonCard } from '../ui/Primitives';
import { FoodImage } from './FoodImage';
import { WhatsAppItemButton } from './WhatsAppItemButton';

interface DealsSectionProps {
  deals: Deal[];
  settings?: Settings;
  loading: boolean;
  error: string | null;
  headingAs?: 'h1' | 'h2';
  onRetry: () => void;
  onOpenDeal: (deal: Deal) => void;
  onQuickAdd: (deal: Deal) => void;
}

function DealCard({
  deal,
  settings,
  onOpenDeal,
  onQuickAdd,
}: {
  deal: Deal;
  settings?: Settings;
  onOpenDeal: (deal: Deal) => void;
  onQuickAdd: (deal: Deal) => void;
}) {
  const unavailable = !deal.is_available;
  const { ref, onPointerMove, onPointerLeave } = useCardTilt<HTMLDivElement>(2.2);

  return (
    <div
      ref={unavailable ? undefined : ref}
      onPointerMove={unavailable ? undefined : onPointerMove}
      onPointerLeave={unavailable ? undefined : onPointerLeave}
      style={{ backgroundImage: 'var(--deal-bg)' }}
      className={`flex gap-[13px] items-center rounded-[18px] p-3.5 text-[var(--text)] shadow-[var(--deal-shadow)] cq-handoff-in transition-transform duration-200 ease-out ${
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
          src={resolveDealImage(deal)}
          alt={deal.name}
          width={96}
          height={96}
          eager
          className={`w-24 h-24 object-cover block ${unavailable ? 'grayscale' : ''}`}
        />
      </button>

      <div className="flex-1 min-w-0">
        <button
          type="button"
          onClick={() => onOpenDeal(deal)}
          className="text-left w-full cursor-pointer"
        >
          <h3 className="text-[17px] font-bold text-[var(--text)] leading-tight">{deal.name}</h3>
          <p className="text-[var(--deal-desc)] text-[13px] mt-[3px] mb-2 line-clamp-2">
            {deal.description}
          </p>
        </button>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--price)] font-black text-[16px] tabular-nums">
              {formatRs(deal.price)}
            </span>
            <ActionProgressButton
              disabled={unavailable}
              onAction={() => onQuickAdd(deal)}
              ariaLabel={`Add ${deal.name} to cart`}
              idleContent={unavailable ? 'Khatam' : '+ Add'}
              className="min-h-[44px] min-w-[82px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:opacity-60 text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap inline-flex items-center justify-center"
            />
          </div>

          <WhatsAppItemButton
            variant="compact"
            settings={settings}
            unavailable={unavailable}
            onAddBelowMin={() => onQuickAdd(deal)}
            product={{
              type: 'deal',
              id: deal.id,
              name: deal.name,
              unitRate: deal.price,
              qty: 1,
              categoryLabel: 'Khaas Deal',
              imageUrl: resolveDealImage(deal),
            }}
          />
        </div>
      </div>
    </div>
  );
}

export function DealsSection({
  deals,
  settings,
  loading,
  error,
  headingAs = 'h2',
  onRetry,
  onOpenDeal,
  onQuickAdd,
}: DealsSectionProps) {
  useEffect(() => {
    if (typeof window === 'undefined' || deals.length === 0) return;
    for (const deal of deals.slice(0, 6)) {
      const src = resolveDealImage(deal);
      if (src) {
        const img = new window.Image();
        img.src = src;
      }
    }
  }, [deals]);

  if (!loading && !error && deals.length === 0) {
    return null;
  }

  const HeadingTag = headingAs;

  return (
    <section id="deals" className="pt-[24px] pb-[10px] px-4 sm:px-5 max-w-[1280px] mx-auto scroll-mt-[152px]">
      <HeadingTag className="font-display text-[26px] sm:text-[30px] font-black text-[var(--text)] mb-1">
        Khaas <span className="text-[var(--accent-light)]">Deals</span>
      </HeadingTag>
      <p className="text-[var(--muted)] text-[14px] mb-[14px]">
        Deal add karte hi seedha cart mein khulegi.
      </p>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {deals.map((deal) => (
            <DealCard
              key={deal.id}
              deal={deal}
              settings={settings}
              onOpenDeal={onOpenDeal}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      )}
    </section>
  );
}
