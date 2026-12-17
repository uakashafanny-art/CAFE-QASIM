import { useMemo, useState } from 'react';
import { CATEGORY_IMAGES, HERO_IMAGE, resolveMenuItemImage } from '../../data/seedData';
import { formatRs } from '../../lib/format';
import type { Category, MenuItem, Settings } from '../../types/db';
import { EmptyState, ErrorState, SkeletonCard } from '../ui/Primitives';
import { CategoryBanner } from './CategoryBanner';
import { FoodImage } from './FoodImage';

interface MenuSectionProps {
  categories: Category[];
  items: MenuItem[];
  settings?: Settings;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onOpenItem: (item: MenuItem) => void;
  onQuickAdd: (item: MenuItem) => void;
}

export function MenuSection({
  categories,
  items,
  settings,
  loading,
  error,
  onRetry,
  onOpenItem,
  onQuickAdd,
}: MenuSectionProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Sab');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const tabs = useMemo(() => ['Sab', ...categories.map((c) => c.name)], [categories]);
  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.name === activeCategory) ?? null,
    [categories, activeCategory]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const catMatch = activeCategory === 'Sab' || item.category_name === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, activeCategory, searchQuery]);

  const fallbackCatImage = useMemo(() => {
    const match = items.find((i) => activeCategory === 'Sab' || i.category_name === activeCategory);
    return (match ? resolveMenuItemImage(match) : null) || CATEGORY_IMAGES[activeCategory] || HERO_IMAGE;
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
    <section id="menu" className="pt-[22px] pb-[6px] px-[14px] max-w-[980px] mx-auto scroll-mt-[110px]">
      <h2 className="font-display text-[26px] font-black text-[var(--text)] mb-1">
        Hamara <span className="text-[var(--accent-light)]">Menu</span>
      </h2>
      <p className="text-[var(--muted)] text-[14px] mb-[14px]">
        Har item par tap karein, tasveer aur rate dekhein, cart mein add karein.
      </p>

      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="🔍 Item dhoondein… maslan malai boti"
        aria-label="Search menu items"
        className="w-full px-4 py-[14px] rounded-[14px] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] bg-[var(--input-bg)] text-[var(--text)] placeholder-[var(--placeholder)] shadow-[0_2px_8px_rgba(28,25,23,0.05)] text-base outline-none transition-colors mb-[14px]"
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
              onMouseEnter={() => setActiveCategory(cat)}
              onFocus={() => setActiveCategory(cat)}
              className={`shrink-0 px-[18px] py-[10px] rounded-full font-extrabold text-[14px] transition-all duration-300 ease-out cursor-pointer whitespace-nowrap border-2 ${
                isSelected
                  ? 'bg-[var(--accent-strong)] text-white border-[var(--accent-strong)] ring-2 ring-orange-300 ring-offset-2 ring-offset-[var(--background)] shadow-[0_0_0_3px_rgba(249,115,22,0.16)]'
                  : 'bg-[var(--tab-bg)] text-[var(--tab-text)] border-[var(--border)] hover:border-[var(--accent-strong)]/50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      <CategoryBanner
        key={activeCategory}
        categoryName={activeCategory}
        bannerType={bannerConfig.bannerType}
        videoUrl={bannerConfig.videoUrl}
        posterUrl={bannerConfig.posterUrl}
        imageUrl={bannerConfig.imageUrl}
        caption={bannerConfig.caption}
        fallbackImageUrl={fallbackCatImage}
      />

      {loading ? (
        <div className="grid grid-cols-2 min-[700px]:grid-cols-3 gap-[14px]">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="Ye item nahi mila"
          description="Doosra naam likh kar dekhein ya Sab category chunein."
        />
      ) : (
        <div className="grid grid-cols-2 min-[700px]:grid-cols-3 gap-[14px]" data-testid="menu-grid">
          {filteredItems.map((item) => {
            const unavailable = !item.is_available;
            return (
              <article
                key={item.id}
                className={`bg-[var(--card)] text-[var(--text)] shadow-[var(--card-shadow)] rounded-[18px] overflow-hidden flex flex-col transition-transform duration-[180ms] animate-card-up ${
                  unavailable ? 'opacity-80' : 'active:scale-[0.97]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="text-left w-full cursor-pointer group focus:outline-none"
                >
                  <div className="relative overflow-hidden h-[132px] w-full">
                    <FoodImage
                      src={resolveMenuItemImage(item)}
                      alt={item.name}
                      className={`w-full h-[132px] object-cover block transition-transform duration-[350ms] group-hover:scale-110 ${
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
                      {item.name}
                    </h3>
                    <p className="text-[var(--muted)] text-[12.5px] leading-[1.35] min-h-[34px] mt-[3px] mb-[9px] line-clamp-2">
                      {item.description || 'Cafe Qasim ki taza tayyar dish.'}
                    </p>
                  </div>
                </button>

                <div className="px-3 pb-[13px] mt-auto flex items-center justify-between gap-2">
                  <span className="text-[var(--price)] font-black text-[16px] tabular-nums whitespace-nowrap">
                    {formatRs(item.rate)}
                  </span>
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => onQuickAdd(item)}
                    aria-label={`Add ${item.name} to cart`}
                    className="bg-[var(--accent-strong)] hover:bg-[var(--accent)] active:scale-[0.93] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:opacity-60 text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {unavailable ? 'Khatam' : '+ Add'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
