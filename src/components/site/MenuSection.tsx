import { useMemo, useState } from 'react';
import { CATEGORY_IMAGES, HERO_IMAGE } from '../../data/seedData';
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
    return match?.image_url || CATEGORY_IMAGES[activeCategory] || HERO_IMAGE;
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
      <h2 className="font-display text-[26px] font-black text-white mb-1">
        Hamara <span className="text-[#fb923c]">Menu</span>
      </h2>
      <p className="text-[#a7d8cb] text-[14px] mb-[14px]">
        Har item par tap karein, tasveer aur rate dekhein, cart mein add karein.
      </p>

      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="🔍 Item dhoondein… maslan malai boti"
        aria-label="Search menu items"
        className="w-full px-4 py-[14px] rounded-[14px] border-2 border-[#0e5a4d] focus:border-[#f97316] bg-[#08302a] text-white placeholder-[#a7d8cb]/70 text-base outline-none transition-colors mb-[14px]"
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
              className={`shrink-0 px-[18px] py-[10px] rounded-full font-extrabold text-[14px] transition-colors cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-[#f97316] text-white'
                  : 'bg-[#0b453c] text-white hover:bg-[#0e5a4d]'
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
                className={`bg-[#0a3a32] rounded-[18px] overflow-hidden flex flex-col transition-transform duration-[180ms] animate-card-up ${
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
                      src={item.image_url}
                      alt={item.name}
                      className={`w-full h-[132px] object-cover block transition-transform duration-[350ms] group-hover:scale-110 ${
                        unavailable ? 'grayscale' : ''
                      }`}
                    />
                    {unavailable ? (
                      <span className="absolute top-2 left-2 bg-[#ef4444] text-white text-[11px] font-black px-[9px] py-[3px] rounded-full">
                        Khatam
                      </span>
                    ) : (
                      item.badge && (
                        <span className="absolute top-2 left-2 bg-[#f97316] text-white text-[11px] font-black px-[9px] py-[3px] rounded-full">
                          {item.badge}
                        </span>
                      )
                    )}
                  </div>
                  <div className="px-3 pt-[11px]">
                    <h3 className="text-[15.5px] font-bold text-white leading-[1.25] min-h-[38px] line-clamp-2">
                      {item.name}
                    </h3>
                    <p className="text-[#a7d8cb] text-[12.5px] leading-[1.35] min-h-[34px] mt-[3px] mb-[9px] line-clamp-2">
                      {item.description || 'Cafe Qasim ki taza tayyar dish.'}
                    </p>
                  </div>
                </button>

                <div className="px-3 pb-[13px] mt-auto flex items-center justify-between gap-2">
                  <span className="text-[#fdba74] font-black text-[16px] tabular-nums whitespace-nowrap">
                    {formatRs(item.rate)}
                  </span>
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => onQuickAdd(item)}
                    aria-label={`Add ${item.name} to cart`}
                    className="bg-[#f97316] hover:bg-[#fb923c] active:scale-[0.93] disabled:bg-[#0b453c] disabled:text-[#a7d8cb] disabled:opacity-60 text-white font-black px-[15px] py-[9px] rounded-[11px] text-[14px] transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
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
