import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { BestsellersStrip } from '../../components/site/BestsellersStrip';
import { CartDrawer } from '../../components/site/CartDrawer';
import { ContactSection } from '../../components/site/ContactSection';
import { DealsSection } from '../../components/site/DealsSection';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { Hero } from '../../components/site/Hero';
import { ItemModal, type ModalProduct } from '../../components/site/ItemModal';
import { Marquee } from '../../components/site/Marquee';
import { MenuSection } from '../../components/site/MenuSection';
import { TopBar } from '../../components/site/TopBar';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS, resolveDealImage, resolveMenuItemImage } from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import {
  getBestsellerItems,
  loadLastOrder,
  resolveReorderItems,
  type SavedOrderEntry,
} from '../../lib/customerHelpers';
import type { Deal, MenuItem } from '../../types/db';

export default function HomePage() {
  const { data: menuData, isLoading: menuLoading, error: menuError, refetch: refetchMenu } = useMenu();
  const { data: dealsData, isLoading: dealsLoading, error: dealsError, refetch: refetchDeals } = useDeals();
  const { data: settingsData } = useSettings();

  const settings = settingsData ?? SEED_SETTINGS;
  const { addItem, syncCatalog } = useCart();
  const { showToast } = useToast();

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

  const bestsellerItems = useMemo(
    () => getBestsellerItems(menuData?.items ?? []),
    [menuData?.items]
  );

  const handleOpenMenuItem = useCallback((item: MenuItem) => {
    setSelectedProduct({
      type: 'item',
      id: item.id,
      name: item.name,
      description: item.description,
      rate: item.rate,
      categoryLabel: item.category_name || 'Menu',
      image_url: resolveMenuItemImage(item),
      is_available: item.is_available,
    });
  }, []);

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

  // Open shared item or deal modal when human lands from /share/item/:id or /share/deal/:id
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

  const handleQuickAddItem = (item: MenuItem) => {
    if (!item.is_available) return;
    addItem({
      type: 'item',
      id: item.id,
      name: item.name,
      rate: item.rate,
      image_url: resolveMenuItemImage(item),
    });
    showToast(`${item.name} cart mein add ho gaya`, 'success');
  };

  const handleQuickAddDeal = (deal: Deal) => {
    if (!deal.is_available) return;
    addItem({
      type: 'deal',
      id: deal.id,
      name: deal.name,
      rate: deal.price,
      image_url: resolveDealImage(deal),
    });
    showToast(`${deal.name} cart mein add ho gaya`, 'success');
    setCartOpen(true);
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
    setCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-28 sm:pb-24 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} />
      <main>
        <Hero settings={settings} />
        <Marquee settings={settings} />

        {lastOrder.length > 0 && !menuLoading && (
          <div className="px-4 sm:px-5 max-w-[1280px] mx-auto pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--surface-2)] border border-[var(--accent)]/35 rounded-2xl px-4 py-3">
              <div className="text-sm font-bold text-[var(--text)]">
                Wohi pasandida order phir se mangwana hai?
              </div>
              <button
                type="button"
                onClick={handleReorderLast}
                className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-4 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pichla order dobara</span>
              </button>
            </div>
          </div>
        )}

        {!menuLoading && !menuError && bestsellerItems.length > 0 && (
          <BestsellersStrip
            items={bestsellerItems}
            settings={settings}
            onOpenItem={handleOpenMenuItem}
            onQuickAdd={handleQuickAddItem}
          />
        )}

        <MenuSection
          categories={menuData?.categories ?? []}
          items={menuData?.items ?? []}
          deals={dealsData ?? []}
          settings={settings}
          loading={menuLoading}
          error={menuError instanceof Error ? menuError.message : null}
          onRetry={() => refetchMenu()}
          onOpenItem={handleOpenMenuItem}
          onQuickAdd={handleQuickAddItem}
          onOpenDeal={handleOpenDeal}
          onQuickAddDeal={handleQuickAddDeal}
        />
        <DealsSection
          deals={dealsData ?? []}
          settings={settings}
          loading={dealsLoading}
          error={dealsError instanceof Error ? dealsError.message : null}
          onRetry={() => refetchDeals()}
          onOpenDeal={handleOpenDeal}
          onQuickAdd={handleQuickAddDeal}
        />
        <ContactSection settings={settings} />
      </main>

      <FloatingCartButton onOpenCart={() => setCartOpen(true)} />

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
