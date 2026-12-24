import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, MapPin, RotateCcw, Search, Tag, UtensilsCrossed } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CartDrawer } from '../../components/site/CartDrawer';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { FoodImage } from '../../components/site/FoodImage';
import { Hero } from '../../components/site/Hero';
import { ItemModal, type ModalProduct } from '../../components/site/ItemModal';
import { Marquee } from '../../components/site/Marquee';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import {
  CATEGORY_IMAGES,
  HERO_IMAGE,
  SEED_SETTINGS,
  resolveDealImage,
  resolveMenuItemImage,
} from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import { getMenuCategoryPath } from '../../lib/categoryRoutes';
import {
  getVariantsForItem,
  loadLastOrder,
  resolveReorderItems,
  type SavedOrderEntry,
} from '../../lib/customerHelpers';
import { formatRs } from '../../lib/format';
import { matchHeroChipTarget } from '../../lib/heroConfig';
import type { Deal, MenuItem } from '../../types/db';

export default function HomePage() {
  const { data: menuData, isLoading: menuLoading } = useMenu();
  const { data: dealsData, isLoading: dealsLoading } = useDeals();
  const { data: settingsData } = useSettings();

  const settings = settingsData ?? SEED_SETTINGS;
  const { addItem, syncCatalog } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ModalProduct | null>(null);
  const [lastOrder, setLastOrder] = useState<SavedOrderEntry[]>([]);

  useEffect(() => {
    document.title = `${settings.cafe_name} Sadiqabad | Paratha, Karahi, BBQ, Chai — Home Delivery`;
  }, [settings.cafe_name]);

  useEffect(() => {
    if (!menuLoading && menuData?.items && menuData.items.length > 0) {
      syncCatalog(menuData.items, dealsData ?? []);
    }
  }, [menuLoading, menuData?.items, dealsData, syncCatalog]);

  useEffect(() => {
    setLastOrder(loadLastOrder());
  }, []);

  const handleOpenMenuItem = useCallback(
    (item: MenuItem) => {
      setSelectedProduct({
        type: 'item',
        id: item.id,
        name: item.name,
        description: item.description,
        rate: item.rate,
        categoryLabel: item.category_name || 'Menu',
        image_url: resolveMenuItemImage(item),
        is_available: item.is_available,
        variants: getVariantsForItem(item, menuData?.items ?? []),
      });
    },
    [menuData?.items]
  );

  const handleOpenDeal = useCallback((deal: Deal) => {
    setSelectedProduct({
      type: 'deal',
      id: deal.id,
      name: deal.name,
      description: deal.description,
      rate: deal.price,
      categoryLabel: 'Khaas Deal',
      image_url: resolveDealImage(deal),
      is_available: deal.is_available,
    });
  }, []);

  // Open shared item or deal modal when landing from /share/item/:id or /share/deal/:id
  useEffect(() => {
    const itemParam = searchParams.get('item');
    const dealParam = searchParams.get('deal');
    if (itemParam && !menuLoading) {
      const targetId = Number(itemParam);
      const found = (menuData?.items ?? []).find((it) => it.id === targetId);
      if (found) {
        handleOpenMenuItem(found);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('item');
      setSearchParams(next, { replace: true });
      return;
    }
    if (dealParam && !dealsLoading) {
      const targetId = Number(dealParam);
      const found = (dealsData ?? []).find((d) => d.id === targetId);
      if (found) {
        handleOpenDeal(found);
      }
      const next = new URLSearchParams(searchParams);
      next.delete('deal');
      setSearchParams(next, { replace: true });
    }
  }, [
    searchParams,
    setSearchParams,
    menuLoading,
    dealsLoading,
    menuData?.items,
    dealsData,
    handleOpenMenuItem,
    handleOpenDeal,
  ]);

  const handleSelectChip = (chipText: string) => {
    const match = matchHeroChipTarget(chipText, menuData?.items ?? [], dealsData ?? []);
    if (!match) {
      navigate('/menu');
      return;
    }
    if (match.type === 'item') {
      handleOpenMenuItem(match.item);
    } else {
      handleOpenDeal(match.deal);
    }
  };

  const handleModalAdd = (product: ModalProduct, qty: number) => {
    if (!product.is_available) return;
    addItem(
      {
        type: product.type,
        id: product.id,
        name: product.name,
        rate: product.rate,
        image_url: product.image_url,
      },
      qty
    );
    showToast(`${product.name} (${qty}) cart mein add ho gaya`, 'success');
    setSelectedProduct(null);
    setCartOpen(true);
  };

  const handleReorderLast = () => {
    const liveItems = menuData?.items ?? [];
    const liveDeals = dealsData ?? [];
    const { toAdd, skippedCount } = resolveReorderItems(
      lastOrder,
      liveItems,
      liveDeals,
      resolveMenuItemImage,
      resolveDealImage
    );
    if (toAdd.length === 0) {
      showToast('Pichle order ke items abhi khatam ya unavailable hain.', 'error');
      return;
    }
    for (const p of toAdd) {
      addItem(
        {
          type: p.type,
          id: p.id,
          name: p.name,
          rate: p.rate,
          image_url: p.image_url,
        },
        p.qty
      );
    }
    if (skippedCount > 0) {
      showToast(
        `${toAdd.length} item(s) cart mein add hue (${skippedCount} khatam hone par skip).`,
        'info'
      );
    } else {
      showToast('Pichla order cart mein dobara add ho gaya!', 'success');
    }
    navigate('/cart');
  };

  const categoryCards = useMemo(() => {
    const cats = menuData?.categories ?? [];
    const items = menuData?.items ?? [];
    return cats.map((cat) => {
      const catItems = items.filter((it) => it.category_name === cat.name);
      const image =
        CATEGORY_IMAGES[cat.name] ||
        (catItems[0] ? resolveMenuItemImage(catItems[0]) : null) ||
        HERO_IMAGE;
      return {
        id: cat.id,
        name: cat.name,
        count: catItems.length,
        image,
        path: getMenuCategoryPath(cat.name),
      };
    });
  }, [menuData?.categories, menuData?.items]);

  const featuredDeals = useMemo(
    () => (dealsData ?? []).filter((d) => d.is_active !== false).slice(0, 3),
    [dealsData]
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-12 transition-colors">
      <TopBar cafeName={settings.cafe_name} />

      <main>
        <Hero settings={settings} onSelectChip={handleSelectChip} />
        <Marquee settings={settings} />

        <div className="max-w-[1280px] mx-auto px-3 sm:px-5 pt-4 space-y-4">
          {/* Category Quick-Navigation Grid (Direct real routes) */}
          <section aria-label="Menu categories">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="flex items-center gap-2">
                <UtensilsCrossed className="w-4 h-4 text-[var(--accent-strong)] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-[19px] sm:text-[22px] font-black text-[var(--text)]">
                  Menu <span className="text-[var(--accent-light)]">Categories</span>
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {lastOrder.length > 0 && !menuLoading && (
                  <button
                    type="button"
                    onClick={handleReorderLast}
                    className="cq-btn-squash min-h-[38px] inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--accent)]/40 text-[var(--nav-text)] font-extrabold text-xs px-3 py-1.5 rounded-full cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Dobara Order</span>
                  </button>
                )}
                <Link
                  to="/menu"
                  className="min-h-[38px] inline-flex items-center gap-1 text-xs sm:text-sm font-extrabold text-[var(--accent-strong)] hover:underline whitespace-nowrap"
                >
                  <span>Poora Menu</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {menuLoading && categoryCards.length === 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={`home-cat-skel-${idx}`}
                    className="h-[100px] sm:h-[120px] rounded-[15px] border border-[var(--border)] cq-shimmer"
                  />
                ))}
              </div>
            ) : (
              <div
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 cq-handoff-in"
                data-testid="home-category-grid"
              >
                {categoryCards.map((cat) => (
                  <Link
                    key={cat.id}
                    to={cat.path}
                    className="group relative rounded-[15px] overflow-hidden h-[88px] sm:h-[118px] bg-[var(--surface-2)] border border-[var(--border)] shadow-[var(--card-shadow)] block transition-transform duration-200 hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    <FoodImage
                      src={cat.image}
                      alt={cat.name}
                      width={260}
                      height={160}
                      eager
                      className="w-full h-full object-cover block transition-transform duration-300 group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
                    />
                    <div className="absolute inset-x-2.5 bottom-2 flex items-end justify-between gap-1 text-white">
                      <span className="font-black text-[14px] sm:text-[14.5px] leading-tight [text-shadow:0_1px_4px_rgba(0,0,0,0.95)]">
                        {cat.name}
                      </span>
                      <span className="text-[10.5px] font-bold text-white/85 tabular-nums whitespace-nowrap">
                        {cat.count} items
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Deals Teaser + Compact Utility Row */}
          <section
            aria-label="Khaas Deals Teaser"
            style={{ backgroundImage: 'var(--deal-bg)' }}
            className="rounded-[18px] border border-[var(--border)] shadow-[var(--deal-shadow)] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="min-w-0 space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent-strong)] uppercase tracking-wide">
                <Tag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Khaas Combo Deals</span>
              </div>
              <div className="font-display text-base sm:text-lg font-black text-[var(--text)] leading-snug">
                {featuredDeals.length > 0
                  ? featuredDeals.map((d) => `${d.name} ${formatRs(d.price)}`).join(' · ')
                  : 'Family, BBQ Platter aur Student Deals'}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/deals"
                data-testid="home-deals-cta"
                className="cq-btn-squash min-h-[44px] inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs sm:text-sm px-4 py-2.5 rounded-full transition-colors whitespace-nowrap"
              >
                <span>Deals Dekhein</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/contact"
                className="min-h-[44px] inline-flex items-center gap-1.5 bg-[var(--surface)]/90 border border-[var(--border)] text-[var(--text)] hover:opacity-90 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-full whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5 text-[var(--accent-strong)]" aria-hidden="true" />
                <span>Location</span>
              </Link>
              <Link
                to="/track"
                className="hidden md:inline-flex min-h-[44px] items-center gap-1.5 bg-[var(--surface)]/90 border border-[var(--border)] text-[var(--text)] hover:opacity-90 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-full whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 text-[var(--accent-strong)]" aria-hidden="true" />
                <span>Track Order</span>
              </Link>
            </div>
          </section>
        </div>
      </main>

      <SiteFooter settings={settings} />
      <FloatingCartButton />
      <MobileBottomNav />

      <ItemModal
        product={selectedProduct}
        settings={settings}
        onClose={() => setSelectedProduct(null)}
        onAdd={handleModalAdd}
      />

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
