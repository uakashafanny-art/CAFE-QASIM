import { useMemo, useState } from 'react';
import { CATEGORY_IMAGES, HERO_IMAGE, resolveDealImage, resolveMenuItemImage } from '../../data/seedData';
import { groupMenuItemsByVariant, type MenuCardGroup } from '../../lib/customerHelpers';
import { formatRs, formatSearchResultsCount } from '../../lib/format';
import type { Category, Deal, MenuItem, Settings } from '../../types/db';
import { EmptyState, ErrorState, SkeletonCard } from '../ui/Primitives';
import { CategoryBanner } from './CategoryBanner';
import { FoodImage } from './FoodImage';
import { WhatsAppItemButton } from './WhatsAppItemButton';

interface MenuSectionProps {
  categories: Category[];
  items: MenuItem[];
  deals?: Deal[];
  settings?: Settings;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenItem: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
  onOpenDeal?: (deal: Deal) => void;
  onQuickAddDeal?: (deal: Deal) => void;
}

function MenuCard({
  group,
  idx,
  settings,
  onOpenItem,
  onQuickAdd,
}: {
  group: MenuCardGroup;
  idx: number;
  settings?: Settings;
  onOpenItem: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
}) {
  const isVariantCard = group.variants.length > 1;
  const defaultIdx = Math.max(
    0,
    group.variants.findIndex((v) => v.item.is_available)
  );
  const [selectedIdx, setSelectedIdx] = useState(defaultIdx);

  const activeVariant = group.variants[selectedIdx] ?? group.variants[0];
  const item = activeVariant.item;
  const unavailable = !item.is_available;

  return (
    <article
      style={{ animationDelay: `${Math.min(idx, 7) * 35}ms` }}
      className={`bg-[var(--card)] text-[var(--text)] shadow-[var(--card-shadow)] rounded-[18px] overflow-hidden flex flex-col transition-transform duration-[180ms] animate-card-up ${
        unavailable ? 'opacity-80' : 'active:scale-[0.99]'
      }`}
    >
      <button
        type="button"
        onClick={() => onOpenItem(item)}
        className="text-left w-full cursor-pointer group"
      >
        <div className="relative overflow-hidden h-[176px] sm:h-[154px] w-full">
          <FoodImage
            src={resolveMenuItemImage(item)}
            alt={isVariantCard ? group.baseName : item.name}
            width={400}
            height={308}
            eager={idx < 4}
            className={`w-full h-full object-cover block transition-transform duration-[350ms] group-hover:scale-105 ${
              unavailable ? 'grayscale' : ''
            }`}
          />
          {unavailable ? (
            <span className="absolute top-2 left-2 bg-[var(--danger)] text-white text-[11px] font-black px-[9px] py-[3px] rounded-full">
              Khatam
            </span>
          ) : (
            item.badge && (
              <span className="absolute top-2 left-2 bg-[var(--accent-strong)] text-white text-[11px] font-black px-[9px] py-[3px] rounded-full">
                {item.badge}
              </span>
            )
          )}
        </div>
        <div className="px-3 pt-[11px]">
          <h3 className="text-[15.5px] font-bold text-[var(--text)] leading-[1.25] min-h-[38px] line-clamp-2">
            {isVariantCard ? group.baseName : item.name}
          </h3>
          <p className="text-[var(--muted)] text-[12.5px] leading-[1.35] min-h-[34px] mt-[3px] mb-[9px] line-clamp-2">
            {item.description || 'Cafe Qasim ki taza tayyar dish.'}
          </p>
        </div>
      </button>

      {isVariantCard && (
        <div
          className="px-3 pb-2.5 flex items-center gap-1.5"
          role="group"
          aria-label={`Select size for ${group.baseName}`}
        >
          {group.variants.map((v, vIdx) => {
            const active = vIdx === selectedIdx;
            return (
              <button
                key={v.item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedIdx(vIdx)}
                className={`flex-1 min-h-[44px] px-2 py-1.5 rounded-[11px] text-[12px] font-extrabold border transition-colors cursor-pointer tabular-nums ${
                  active
                    ? 'bg-[var(--surface-2)] text-[var(--nav-text)] border-[var(--accent-strong)]'
                    : 'bg-[var(--input-bg)] text-[var(--muted)] border-[var(--border)] hover:border-[var(--accent-strong)]/50'
                }`}
              >
                <span className="block leading-tight">{v.label}</span>
                <span className="block text-[11px] font-black leading-tight mt-0.5 text-[var(--price)]">
                  {formatRs(v.item.rate)}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="px-3 pb-[13px] mt-auto space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[var(--price)] font-black text-[16px] tabular-nums whitespace-nowrap">
            {formatRs(item.rate)}
          </span>
          <button
            type="button"
            disabled={unavailable}
            onClick={() => onQuickAdd(item)}
            aria-label={`Add ${item.name} to cart`}
            className="min-h-[44px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] active:scale-[0.93] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:opacity-60 text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            {unavailable ? 'Khatam' : '+ Add'}
          </button>
        </div>

        <WhatsAppItemButton
          settings={settings}
          unavailable={unavailable}
          onAddBelowMin={() => onQuickAdd(item)}
          product={{
            type: 'item',
            id: item.id,
            name: isVariantCard ? group.baseName : item.name,
            sizeLabel: isVariantCard ? activeVariant.label : undefined,
            unitRate: item.rate,
            qty: 1,
            categoryLabel: item.category_name || 'Menu',
            imageUrl: resolveMenuItemImage(item),
          }}
        />
      </div>
    </article>
  );
}

export function MenuSection({
  categories,
  items,
  deals = [],
  settings,
  loading,
  error,
  onRetry,
  onOpenItem,
  onQuickAdd,
  onOpenDeal,
  onQuickAddDeal,
}: MenuSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Sab');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const tabs = useMemo(
    () => Array.from(new Set(['Sab', ...categories.map((c) => c.name.trim()).filter(Boolean)])),
    [categories]
  );
  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.name === activeCategory) ?? null,
    [categories, activeCategory]
  );

  const filteredItems = useMemo(() => {
    if (isSearching) {
      return items.filter(
        (item) =>
          item.name.toLowerCase().includes(normalizedQuery) ||
          (item.category_name ?? '').toLowerCase().includes(normalizedQuery) ||
          (item.description ?? '').toLowerCase().includes(normalizedQuery) ||
          (item.badge ?? '').toLowerCase().includes(normalizedQuery)
      );
    }
    return items.filter((item) => activeCategory === 'Sab' || item.category_name === activeCategory);
  }, [items, activeCategory, isSearching, normalizedQuery]);

  const matchingDeals = useMemo(() => {
    if (!isSearching) return [];
    return deals.filter(
      (deal) =>
        deal.name.toLowerCase().includes(normalizedQuery) ||
        (deal.description ?? '').toLowerCase().includes(normalizedQuery) ||
        (deal.badge ?? '').toLowerCase().includes(normalizedQuery)
    );
  }, [deals, isSearching, normalizedQuery]);

  const groupedCards = useMemo(
    () => groupMenuItemsByVariant(filteredItems),
    [filteredItems]
  );

  const fallbackCatImage = useMemo(() => {
    const match = items.find((i) => activeCategory === 'Sab' || i.category_name === activeCategory);
    return CATEGORY_IMAGES[activeCategory] || (match ? resolveMenuItemImage(match) : null) || HERO_IMAGE;
  }, [items, activeCategory]);

  const bannerConfig =
    activeCategory === 'Sab'
      ? {
          bannerType: settings?.all_banner_type,
          videoUrl: settings?.all_banner_video_url,
          posterUrl: settings?.all_banner_poster_url,
          imageUrl: settings?.all_banner_image_url,
          caption: settings?.all_banner_caption,
        }
      : {
          bannerType: activeCategoryObj?.banner_type,
          videoUrl: activeCategoryObj?.banner_video_url,
          posterUrl: activeCategoryObj?.banner_poster_url,
          imageUrl: activeCategoryObj?.banner_image_url,
          caption: activeCategoryObj?.banner_caption,
        };

  return (
    <section id="menu" className="pt-[24px] pb-[10px] px-4 sm:px-5 max-w-[1280px] mx-auto scroll-mt-[138px] sm:scroll-mt-[142px]">
      <h2 className="font-display text-[26px] sm:text-[30px] font-black text-[var(--text)] mb-1">
        Hamara <span className="text-[var(--accent-light)]">Menu</span>
      </h2>
      <p className="text-[var(--muted)] text-[14px] mb-[14px]">
        Har item par tap karein, tasveer aur rate dekhein, cart mein add karein.
      </p>

      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Item naam ya category dhoondein… maslan malai boti"
        aria-label="Search menu items"
        className="w-full min-h-[48px] px-4 py-[12px] rounded-[14px] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] bg-[var(--input-bg)] text-[var(--text)] placeholder-[var(--placeholder)] shadow-[0_2px_8px_rgba(28,25,23,0.05)] text-base outline-none transition-colors mb-[14px]"
      />

      <div className="flex gap-2 overflow-x-auto pb-3 no-scrollbar" role="tablist" aria-label="Menu categories">
        {tabs.map((cat) => {
          const isSelected = cat === activeCategory;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveCategory(cat)}
              className={`shrink-0 min-h-[44px] px-[18px] py-[10px] rounded-full font-extrabold text-[14px] transition-colors cursor-pointer whitespace-nowrap border ${
                isSelected
                  ? 'bg-[var(--accent-strong)] text-white border-[var(--accent-strong)]'
                  : 'bg-[var(--tab-bg)] text-[var(--tab-text)] border-[var(--border)] hover:border-[var(--accent-strong)]/50'
              }`}
            >
              {cat}
            </button>
          );
        })}
        {loading &&
          categories.length === 0 &&
          Array.from({ length: 6 }).map((_, idx) => (
            <span
              key={`cat-skel-${idx}`}
              aria-hidden="true"
              className="shrink-0 h-[44px] w-24 rounded-full bg-[var(--skeleton-bg)] border border-[var(--border)] animate-pulse"
            />
          ))}
      </div>

      {!isSearching &&
        (loading && categories.length === 0 ? (
          <div
            aria-hidden="true"
            className="h-[230px] rounded-[20px] bg-[var(--skeleton-bg)] border border-[var(--border)] animate-pulse mb-4"
          />
        ) : (
          <CategoryBanner
            key={`banner-${activeCategory}`}
            categoryName={activeCategory}
            bannerType={bannerConfig.bannerType}
            videoUrl={bannerConfig.videoUrl}
            posterUrl={bannerConfig.posterUrl}
            imageUrl={bannerConfig.imageUrl}
            caption={bannerConfig.caption}
            fallbackImageUrl={fallbackCatImage}
          />
        ))}

      {isSearching && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl px-4 py-2 mb-4 text-sm"
          data-testid="search-results-banner"
        >
          <span className="font-bold text-[var(--text)] tabular-nums">
            {formatSearchResultsCount(groupedCards.length + matchingDeals.length)} poore menu mein se
            {activeCategory !== 'Sab' ? ' (saari categories)' : ''}
          </span>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="min-h-[44px] px-4 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--accent-strong)] font-extrabold text-xs hover:opacity-85 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : groupedCards.length === 0 && matchingDeals.length === 0 ? (
        <EmptyState
          title="Ye item nahi mila"
          description="Doosra naam likh kar dekhein ya Clear par tap karke poora menu dekhein."
        />
      ) : (
        <div
          key={`grid-${isSearching ? 'search' : activeCategory}`}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
          data-testid="menu-grid"
        >
          {groupedCards.map((group, idx) => (
            <MenuCard
              key={group.key}
              group={group}
              idx={idx}
              settings={settings}
              onOpenItem={onOpenItem}
              onQuickAdd={onQuickAdd}
            />
          ))}
          {matchingDeals.map((deal) => (
            <article
              key={`search-deal-${deal.id}`}
              className={`bg-[var(--card)] text-[var(--text)] shadow-[var(--card-shadow)] rounded-[18px] overflow-hidden flex flex-col border border-[var(--accent)]/35 ${
                deal.is_available ? 'active:scale-[0.99]' : 'opacity-80'
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenDeal?.(deal)}
                className="text-left w-full cursor-pointer group"
              >
                <div className="relative overflow-hidden h-[176px] sm:h-[154px] w-full">
                  <FoodImage
                    src={resolveDealImage(deal)}
                    alt={deal.name}
                    width={400}
                    height={308}
                    className={`w-full h-full object-cover block transition-transform duration-[350ms] group-hover:scale-105 ${
                      deal.is_available ? '' : 'grayscale'
                    }`}
                  />
                  <span className="absolute top-2 left-2 bg-[var(--accent-strong)] text-white text-[11px] font-black px-[9px] py-[3px] rounded-full">
                    {deal.badge || 'Deal'}
                  </span>
                </div>
                <div className="px-3 pt-[11px]">
                  <h3 className="text-[15.5px] font-bold text-[var(--text)] leading-[1.25] min-h-[38px] line-clamp-2">
                    {deal.name}
                  </h3>
                  <p className="text-[var(--muted)] text-[12.5px] leading-[1.35] min-h-[34px] mt-[3px] mb-[9px] line-clamp-2">
                    {deal.description || 'Cafe Qasim khaas combo deal.'}
                  </p>
                </div>
              </button>
              <div className="px-3 pb-[13px] mt-auto space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--price)] font-black text-[16px] tabular-nums whitespace-nowrap">
                    {formatRs(deal.price)}
                  </span>
                  <button
                    type="button"
                    disabled={!deal.is_available}
                    onClick={() => onQuickAddDeal?.(deal)}
                    aria-label={`Add ${deal.name} to cart`}
                    className="min-h-[44px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {deal.is_available ? '+ Add' : 'Khatam'}
                  </button>
                </div>

                <WhatsAppItemButton
                  settings={settings}
                  unavailable={!deal.is_available}
                  onAddBelowMin={() => onQuickAddDeal?.(deal)}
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
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
