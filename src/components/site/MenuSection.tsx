import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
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
    if (activeCategory !== 'Sab' || q) {
      return items.filter((item) => {
        const catMatch = activeCategory === 'Sab' || item.category_name === activeCategory;
        if (!catMatch) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          (item.description ?? '').toLowerCase().includes(q)
        );
      });
    }

    // In "Sab" browse mode, interleave across categories (featured/badged items first)
    // so the top rows showcase variety across Nashta, Karahi, BBQ, Salan, Fast Food, and Chai.
    const orderedCats = categories.map((c) => c.name);
    const buckets = new Map<string, MenuItem[]>();
    for (const catName of orderedCats) {
      buckets.set(catName, []);
    }
    for (const item of items) {
      const key = item.category_name ?? 'Other';
      const arr = buckets.get(key) ?? [];
      arr.push(item);
      buckets.set(key, arr);
    }
    for (const [, arr] of buckets) {
      arr.sort((a, b) => Number(Boolean(b.badge)) - Number(Boolean(a.badge)));
    }

    const interleaved: MenuItem[] = [];
    let added = true;
    while (added) {
      added = false;
      for (const [, arr] of buckets) {
        const next = arr.shift();
        if (next) {
          interleaved.push(next);
          added = true;
        }
      }
    }
    return interleaved;
  }, [items, categories, activeCategory, searchQuery]);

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
    <section id="menu" className="pt-6 pb-2 px-3.5 max-w-[980px] mx-auto scroll-mt-28">
      <h2 className="font-display text-2xl sm:text-[26px] font-black text-white">
        Hamara <span className="text-[#fb923c]">Menu</span>
      </h2>
      <p className="text-[#a7d8cb] text-sm mt-1 mb-3.5">
        Har item par tap karein, tasveer aur rate dekhein, cart mein add karein.
      </p>

      <div className="relative mb-3.5">
        <Search className="w-4 h-4 text-[#a7d8cb] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Item dhoondein… maslan malai boti"
          aria-label="Search menu items"
          className="w-full pl-11 pr-4 py-3.5 rounded-[14px] border-2 border-[#0e5a4d] focus:border-[#f97316] bg-[#08302a] text-white placeholder-[#a7d8cb]/70 text-base outline-none transition-colors"
        />
      </div>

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
              className={`shrink-0 px-4 py-2.5 rounded-full font-extrabold text-sm transition-colors cursor-pointer whitespace-nowrap min-h-[40px] ${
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
      />

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 mt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <SkeletonCard key={idx} />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title="Is category ya search mein koi item nahi mila"
          description="Doosra naam likh kar dekhein ya Sab category chunein."
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 mt-2">
          {filteredItems.map((item) => {
            const unavailable = !item.is_available;
            return (
              <article
                key={item.id}
                className={`bg-[#0a3a32] rounded-[18px] overflow-hidden flex flex-col border border-[#0e5a4d]/50 transition-transform duration-200 ${
                  unavailable ? 'opacity-80' : 'hover:-translate-y-0.5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onOpenItem(item)}
                  className="text-left w-full cursor-pointer group focus:outline-none"
                >
                  <div className="relative overflow-hidden aspect-[4/3]">
                    <FoodImage
                      src={item.image_url}
                      alt={item.name}
                      className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                        unavailable ? 'grayscale' : ''
                      }`}
                    />
                    {unavailable ? (
                      <span className="absolute top-2 left-2 bg-[#ef4444] text-white text-[11px] font-black px-2.5 py-0.5 rounded-full">
                        Khatam
                      </span>
                    ) : (
                      item.badge && (
                        <span className="absolute top-2 left-2 bg-[#f97316] text-white text-[11px] font-black px-2.5 py-0.5 rounded-full">
                          {item.badge}
                        </span>
                      )
                    )}
                  </div>
                  <div className="px-3 pt-2.5">
                    <h3 className="text-[15px] sm:text-base font-extrabold text-white leading-snug line-clamp-2 min-h-[2.4rem]">
                      {item.name}
                    </h3>
                    <p className="text-[#a7d8cb] text-xs leading-relaxed line-clamp-2 min-h-[2.1rem] mt-1">
                      {item.description || 'Cafe Qasim ki taza tayyar dish.'}
                    </p>
                  </div>
                </button>

                <div className="px-3 pb-3 pt-2 mt-auto flex items-center justify-between gap-2">
                  <span className="text-[#fb923c] font-black text-base tabular-nums whitespace-nowrap">
                    {formatRs(item.rate)}
                  </span>
                  <button
                    type="button"
                    disabled={unavailable}
                    onClick={() => onQuickAdd(item)}
                    aria-label={`Add ${item.name} to cart`}
                    className="bg-[#f97316] hover:bg-[#fb923c] disabled:bg-[#0b453c] disabled:text-[#a7d8cb] disabled:opacity-60 text-white font-black px-3.5 py-2 rounded-[11px] text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap min-h-[40px]"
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
