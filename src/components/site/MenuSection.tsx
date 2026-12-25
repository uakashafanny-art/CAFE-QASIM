import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORY_IMAGES, HERO_IMAGE, resolveDealImage, resolveMenuItemImage } from '../../data/seedData';
import { getMenuCategoryPath } from '../../lib/categoryRoutes';
import { groupMenuItemsByVariant, type MenuCardGroup } from '../../lib/customerHelpers';
import { formatRs, formatSearchResultsCount } from '../../lib/format';
import { prefersReducedMotion, useCardTilt } from '../../lib/motion';
import type { Category, Deal, MenuItem, Settings } from '../../types/db';
import { ActionProgressButton } from '../ui/ActionProgressButton';
import { EmptyState, ErrorState, SkeletonCard } from '../ui/Primitives';
import { BestsellersStrip } from './BestsellersStrip';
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
  selectedCategoryName?: string | null;
  showAllItems?: boolean;
  onSelectCategoryRoute?: (categoryName: string | 'Sab' | 'All') => void;
  unknownSlug?: string | null;
  initialSearchQuery?: string;
}

export function MenuCard({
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
  const { ref, onPointerMove, onPointerLeave } = useCardTilt<HTMLElement>(2.2);

  return (
    <article
      ref={unavailable ? undefined : ref}
      onPointerMove={unavailable ? undefined : onPointerMove}
      onPointerLeave={unavailable ? undefined : onPointerLeave}
      style={{ animationDelay: `${Math.min(idx, 7) * 35}ms` }}
      className={`bg-[var(--card)] text-[var(--text)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-[18px] overflow-hidden flex flex-col transition-transform duration-200 ease-out animate-card-up ${
        unavailable ? 'opacity-80' : 'active:scale-[0.99]'
      }`}
    >
      <button
        type="button"
        onClick={() => onOpenItem(item)}
        className="text-left w-full cursor-pointer group"
      >
        <div className="relative overflow-hidden h-[168px] sm:h-[154px] w-full">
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
                className={`cq-btn-squash flex-1 min-h-[44px] px-2 py-1.5 rounded-[11px] text-[12px] font-extrabold border transition-colors cursor-pointer tabular-nums ${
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
          <ActionProgressButton
            disabled={unavailable}
            onAction={() => onQuickAdd(item)}
            ariaLabel={`Add ${item.name} to cart`}
            idleContent={unavailable ? 'Khatam' : '+ Add'}
            className="min-h-[44px] min-w-[82px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:opacity-60 text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap inline-flex items-center justify-center"
          />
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
  selectedCategoryName = null,
  showAllItems = false,
  onSelectCategoryRoute,
  unknownSlug = null,
  initialSearchQuery = '',
}: MenuSectionProps) {
  const [internalCat, setInternalCat] = useState<string>('Sab');
  const [searchQuery, setSearchQuery] = useState<string>(initialSearchQuery);
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    setSearchQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  const activeCategory = onSelectCategoryRoute
    ? selectedCategoryName
      ? selectedCategoryName
      : showAllItems
        ? 'All'
        : 'Sab'
    : internalCat;

  const isRouteMode = Boolean(onSelectCategoryRoute);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;
  const searchExpanded = searchFocused || isSearching;

  const tabs = useMemo(() => {
    const catNames = categories.map((c) => c.name.trim()).filter(Boolean);
    return Array.from(new Set(['Sab', ...catNames]));
  }, [categories]);

  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillRect, setPillRect] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  const activeTabKey = activeCategory === 'All' ? 'Sab' : activeCategory;

  const measureActiveTab = useCallback(() => {
    const activeBtn = tabButtonRefs.current[activeTabKey];
    if (!activeBtn) return;
    setPillRect({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    });
  }, [activeTabKey]);

  useLayoutEffect(() => {
    measureActiveTab();
  }, [measureActiveTab, tabs, loading]);

  useEffect(() => {
    window.addEventListener('resize', measureActiveTab);
    return () => window.removeEventListener('resize', measureActiveTab);
  }, [measureActiveTab]);

  const handleSelectCategory = (cat: string) => {
    if (onSelectCategoryRoute) {
      onSelectCategoryRoute(cat);
    } else {
      setInternalCat(cat);
    }
    const btn = tabButtonRefs.current[cat];
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  };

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
    return items.filter(
      (item) =>
        activeCategory === 'Sab' ||
        activeCategory === 'All' ||
        item.category_name === activeCategory
    );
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

  const categorySummaries = useMemo(() => {
    return categories.map((cat) => {
      const catItems = items.filter((it) => it.category_name === cat.name);
      const minPrice =
        catItems.length > 0 ? Math.min(...catItems.map((it) => it.rate)) : 0;
      const sampleImg =
        CATEGORY_IMAGES[cat.name] ||
        (catItems[0] ? resolveMenuItemImage(catItems[0]) : null) ||
        HERO_IMAGE;
      return {
        category: cat,
        count: catItems.length,
        minPrice,
        image: sampleImg,
        path: getMenuCategoryPath(cat.name),
      };
    });
  }, [categories, items]);

  const bestsellerItems = useMemo(
    () =>
      items.filter(
        (it) =>
          it.is_active !== false &&
          (it.badge ?? '').trim().toLowerCase() === 'bestseller'
      ),
    [items]
  );

  const fallbackCatImage = useMemo(() => {
    const match = items.find(
      (i) =>
        activeCategory === 'Sab' ||
        activeCategory === 'All' ||
        i.category_name === activeCategory
    );
    return (
      CATEGORY_IMAGES[activeCategory] ||
      (match ? resolveMenuItemImage(match) : null) ||
      HERO_IMAGE
    );
  }, [items, activeCategory]);

  const bannerConfig =
    activeCategory === 'Sab' || activeCategory === 'All'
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

  const isOverviewHub =
    isRouteMode && !isSearching && !selectedCategoryName && !showAllItems && !unknownSlug;

  return (
    <section id="menu" className="pt-4 pb-6 px-4 sm:px-5 max-w-[1280px] mx-auto">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h1 className="font-display text-[24px] sm:text-[32px] font-black text-[var(--text)] leading-tight">
            {selectedCategoryName ? (
              <>
                {selectedCategoryName}{' '}
                <span className="text-[var(--accent-light)]">Menu</span>
              </>
            ) : (
              <>
                Hamara <span className="text-[var(--accent-light)]">Menu</span>
              </>
            )}
          </h1>
          <p className="text-[var(--muted)] text-[13.5px] sm:text-[14px] mt-0.5">
            {selectedCategoryName
              ? `Sirf ${selectedCategoryName} ke taza items — direct order ya WhatsApp karein.`
              : 'Category chunein ya seedha item naam search karein.'}
          </p>
        </div>

        {selectedCategoryName && isRouteMode && (
          <Link
            to="/menu"
            className="text-xs sm:text-sm font-extrabold text-[var(--accent-strong)] hover:underline whitespace-nowrap"
          >
            ← Sab Categories
          </Link>
        )}
      </div>

      {/* Expand-on-focus Menu Search */}
      <div
        data-testid="menu-search-wrap"
        data-expanded={searchExpanded ? 'true' : 'false'}
        className={`relative mb-3.5 w-full transition-[max-width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          searchExpanded ? 'sm:max-w-full scale-[1.005]' : 'sm:max-w-[540px]'
        }`}
      >
        <Search
          className={`w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors duration-200 ${
            searchExpanded ? 'text-[var(--accent-strong)]' : 'text-[var(--muted)]'
          }`}
          aria-hidden="true"
        />
        <input
          id="menu-search-input"
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          placeholder="Item naam ya category dhoondein… maslan malai boti"
          aria-label="Search menu items"
          className={`w-full min-h-[48px] pl-11 pr-11 py-[12px] rounded-[14px] border-2 bg-[var(--input-bg)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none transition-[border-color,box-shadow] duration-200 ${
            searchExpanded
              ? 'border-[var(--accent-strong)] shadow-[0_6px_22px_rgba(234,88,12,0.14)]'
              : 'border-[var(--border)] shadow-[0_2px_8px_rgba(28,25,23,0.05)]'
          }`}
        />
        {isSearching && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
            className="cq-pop-in absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)] inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Category Route Tabs with Gliding Active Pill */}
      <div
        ref={tablistRef}
        className="relative flex gap-2 overflow-x-auto pb-3 no-scrollbar"
        role="tablist"
        aria-label="Menu categories"
      >
        {pillRect.ready && !unknownSlug && (
          <span
            aria-hidden="true"
            data-testid="category-active-pill"
            style={{
              width: `${pillRect.width}px`,
              transform: `translate3d(${pillRect.left}px, 0, 0)`,
            }}
            className="pointer-events-none absolute top-0 left-0 h-[44px] rounded-full bg-[var(--accent-strong)] shadow-sm z-0 transition-[transform,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
        )}
        {tabs.map((cat) => {
          const isSelected = !unknownSlug && cat === activeTabKey;
          return (
            <button
              key={cat}
              ref={(el) => {
                tabButtonRefs.current[cat] = el;
              }}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => handleSelectCategory(cat)}
              className={`relative z-10 cq-btn-squash shrink-0 min-h-[44px] px-[18px] py-[10px] rounded-full font-extrabold text-[14px] transition-colors duration-200 cursor-pointer whitespace-nowrap border ${
                isSelected
                  ? pillRect.ready
                    ? 'bg-transparent text-white border-transparent'
                    : 'bg-[var(--accent-strong)] text-white border-[var(--accent-strong)]'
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
              className="shrink-0 h-[44px] w-24 rounded-full border border-[var(--border)] cq-shimmer"
            />
          ))}
      </div>

      {unknownSlug && !loading && !isSearching && (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-6 text-center mb-4">
          <p className="text-lg font-extrabold text-[var(--text)]">Ye category nahi mili</p>
          <p className="text-sm text-[var(--muted)] mt-1">
            Upar diye gaye categories mein se kisi par tap karein ya sab categories dekhein.
          </p>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 mt-4 min-h-[44px] px-5 py-2.5 rounded-full bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm"
          >
            Sab Categories Dekhein
          </Link>
        </div>
      )}

      {isSearching && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-2)] border border-[var(--border)] rounded-2xl px-4 py-2 mb-4 text-sm cq-handoff-in"
          data-testid="search-results-banner"
        >
          <span className="font-bold text-[var(--text)] tabular-nums">
            {formatSearchResultsCount(groupedCards.length + matchingDeals.length)} poore menu mein se
            {selectedCategoryName ? ' (saari categories)' : ''}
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
      ) : isOverviewHub ? (
        /* Dedicated Menu Overview (/menu): Category cards + Bestsellers strip for minimal scroll */
        <div className="space-y-5 cq-handoff-in" data-testid="menu-category-hub">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-3">
            {categorySummaries.map(({ category, count, minPrice, image, path }) => (
              <Link
                key={category.id}
                to={path}
                data-testid={`category-card-${category.name}`}
                className="group bg-[var(--card)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-[16px] overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
              >
                <div className="relative h-[96px] sm:h-[112px] w-full overflow-hidden">
                  <FoodImage
                    src={image}
                    alt={category.name}
                    width={320}
                    height={180}
                    eager
                    className="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
                  />
                  <div className="absolute bottom-2 left-2.5 right-2.5 text-white font-black text-[14.5px] sm:text-[15px] leading-tight [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
                    {category.name}
                  </div>
                </div>
                <div className="px-2.5 py-2 flex items-center justify-between text-[11.5px] font-bold text-[var(--muted)] tabular-nums">
                  <span>{count} items</span>
                  {minPrice > 0 && (
                    <span className="text-[var(--price)] font-extrabold">Rs {minPrice}+</span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {bestsellerItems.length > 0 && (
            <BestsellersStrip
              items={bestsellerItems}
              settings={settings}
              onOpenItem={onOpenItem}
              onQuickAdd={onQuickAdd}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface)] border border-[var(--border)] rounded-2xl px-4 py-3">
            <span className="text-xs sm:text-sm font-bold text-[var(--muted)]">
              Tamam {items.length} menu items ek saath dekhne hain?
            </span>
            <Link
              to="/menu/all"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-full bg-[var(--surface-2)] border border-[var(--accent)]/35 text-[var(--nav-text)] font-extrabold text-xs sm:text-sm hover:opacity-90 whitespace-nowrap"
            >
              <span>Poora Menu List</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : !unknownSlug ? (
        <>
          {!isSearching && (
            <CategoryBanner
              key={`banner-${activeCategory}`}
              categoryName={activeCategory === 'All' ? 'Sab' : activeCategory}
              bannerType={bannerConfig.bannerType}
              videoUrl={bannerConfig.videoUrl}
              posterUrl={bannerConfig.posterUrl}
              imageUrl={bannerConfig.imageUrl}
              caption={bannerConfig.caption}
              fallbackImageUrl={fallbackCatImage}
            />
          )}

          {groupedCards.length === 0 && matchingDeals.length === 0 ? (
            <EmptyState
              title="Ye item nahi mila"
              description="Doosra naam likh kar dekhein ya Clear par tap karke items dekhein."
            />
          ) : (
            <div
              key={`grid-${isSearching ? 'search' : activeCategory}`}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 cq-handoff-in"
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
                    <div className="relative overflow-hidden h-[168px] sm:h-[154px] w-full">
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
                      <ActionProgressButton
                        disabled={!deal.is_available}
                        onAction={() => onQuickAddDeal?.(deal)}
                        ariaLabel={`Add ${deal.name} to cart`}
                        idleContent={deal.is_available ? '+ Add' : 'Khatam'}
                        className="min-h-[44px] min-w-[82px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] cursor-pointer disabled:cursor-not-allowed whitespace-nowrap inline-flex items-center justify-center"
                      />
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
        </>
      ) : null}
    </section>
  );
}
