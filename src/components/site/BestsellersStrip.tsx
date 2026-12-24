import { Flame } from 'lucide-react';
import { resolveMenuItemImage } from '../../data/seedData';
import { parseSizeVariant } from '../../lib/customerHelpers';
import { formatRs } from '../../lib/format';
import type { MenuItem, Settings } from '../../types/db';
import { ActionProgressButton } from '../ui/ActionProgressButton';
import { FoodImage } from './FoodImage';
import { WhatsAppItemButton } from './WhatsAppItemButton';

interface BestsellersStripProps {
  items: MenuItem[];
  settings?: Settings;
  onOpenItem: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
}

export function BestsellersStrip({ items, settings, onOpenItem, onQuickAdd }: BestsellersStripProps) {
  if (items.length === 0) return null;

  return (
    <section
      aria-label="Bestsellers"
      className="pt-5 pb-1 px-4 sm:px-5 max-w-[1280px] mx-auto"
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[var(--surface-2)] text-[var(--accent-strong)]">
            <Flame className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="font-display text-[20px] sm:text-[23px] font-black text-[var(--text)] leading-tight">
            Sab ke <span className="text-[var(--accent-light)]">Bestsellers</span>
          </h2>
        </div>
        <span className="text-xs font-bold text-[var(--muted)] whitespace-nowrap">
          Scroll →
        </span>
      </div>

      <div
        className="flex gap-3 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar"
        role="list"
        aria-label="Bestseller items"
      >
        {items.map((item, idx) => {
          const unavailable = !item.is_available;
          return (
            <article
              key={`best-${item.id}`}
              role="listitem"
              className={`snap-start shrink-0 w-[196px] sm:w-[216px] bg-[var(--card)] text-[var(--text)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-[18px] overflow-hidden flex flex-col transition-transform duration-200 ${
                unavailable ? 'opacity-80' : 'hover:-translate-y-0.5'
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenItem(item)}
                className="text-left w-full cursor-pointer group"
              >
                <div className="relative h-[126px] w-full overflow-hidden">
                  <FoodImage
                    src={resolveMenuItemImage(item)}
                    alt={item.name}
                    width={432}
                    height={252}
                    eager={idx < 3}
                    className={`w-full h-full object-cover block transition-transform duration-300 group-hover:scale-105 ${
                      unavailable ? 'grayscale' : ''
                    }`}
                  />
                  <span className="absolute top-2 left-2 bg-[var(--accent-strong)] text-white text-[10.5px] font-black px-2.5 py-0.5 rounded-full">
                    {unavailable ? 'Khatam' : 'Bestseller'}
                  </span>
                </div>
                <div className="px-3 pt-2.5 pb-1">
                  <h3 className="text-[14px] font-bold text-[var(--text)] leading-snug line-clamp-2 min-h-[36px]">
                    {item.name}
                  </h3>
                </div>
              </button>

              <div className="px-3 pb-3 mt-auto space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--price)] font-black text-[14.5px] tabular-nums whitespace-nowrap">
                    {formatRs(item.rate)}
                  </span>
                  <ActionProgressButton
                    disabled={unavailable}
                    onAction={() => onQuickAdd(item)}
                    ariaLabel={`Add ${item.name} to cart`}
                    idleContent={unavailable ? 'Khatam' : '+ Add'}
                    className="min-h-[44px] min-w-[78px] px-3.5 rounded-[11px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:opacity-60 text-white font-black text-[13px] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap inline-flex items-center justify-center"
                  />
                </div>

                {(() => {
                  const parsedSize = parseSizeVariant(item.name);
                  return (
                    <WhatsAppItemButton
                      variant="compact"
                      settings={settings}
                      unavailable={unavailable}
                      onAddBelowMin={() => onQuickAdd(item)}
                      product={{
                        type: 'item',
                        id: item.id,
                        name: parsedSize ? parsedSize.baseName : item.name,
                        sizeLabel: parsedSize?.size,
                        unitRate: item.rate,
                        qty: 1,
                        categoryLabel: item.category_name || 'Bestseller',
                        imageUrl: resolveMenuItemImage(item),
                      }}
                    />
                  );
                })()}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
