import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { CartDrawer } from '../../components/site/CartDrawer';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { ItemModal, type ModalProduct } from '../../components/site/ItemModal';
import { MenuSection } from '../../components/site/MenuSection';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import {
  SEED_CATEGORIES,
  SEED_SETTINGS,
  resolveDealImage,
  resolveMenuItemImage,
} from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import { findCategoryBySlug, getMenuCategoryPath } from '../../lib/categoryRoutes';
import { getVariantsForItem } from '../../lib/customerHelpers';
import type { Deal, MenuItem } from '../../types/db';

export default function MenuPage() {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { data: menuData, isLoading: menuLoading, error: menuError, refetch: refetchMenu } = useMenu();
  const { data: dealsData } = useDeals();
  const { data: settingsData } = useSettings();

  const settings = settingsData ?? SEED_SETTINGS;
  const { addItem, syncCatalog } = useCart();
  const { showToast } = useToast();

  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ModalProduct | null>(null);

  const categories = menuData?.categories ?? SEED_CATEGORIES;
  const cleanSlug = categorySlug?.trim().toLowerCase() || '';
  const showAllItems = cleanSlug === 'all' || cleanSlug === 'sab';

  const matchedCategory = useMemo(
    () => (cleanSlug && !showAllItems ? findCategoryBySlug(cleanSlug, categories) : null),
    [cleanSlug, showAllItems, categories]
  );

  const unknownSlug =
    cleanSlug && !showAllItems && !matchedCategory && !menuLoading ? cleanSlug : null;

  useEffect(() => {
    if (matchedCategory) {
      document.title = `${matchedCategory.name} Menu — ${settings.cafe_name}`;
    } else {
      document.title = `Menu — ${settings.cafe_name}`;
    }
  }, [matchedCategory, settings.cafe_name]);

  useEffect(() => {
    if (!menuLoading && menuData?.items && menuData.items.length > 0) {
      syncCatalog(menuData.items, dealsData ?? []);
    }
  }, [menuLoading, menuData?.items, dealsData, syncCatalog]);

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

  const handleSelectCategoryRoute = (categoryName: string | 'Sab' | 'All') => {
    if (categoryName === 'Sab') {
      navigate('/menu');
      return;
    }
    if (categoryName === 'All') {
      navigate('/menu/all');
      return;
    }
    navigate(getMenuCategoryPath(categoryName));
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-16 transition-colors">
      <TopBar cafeName={settings.cafe_name} />

      <main>
        <MenuSection
          categories={categories}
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
          selectedCategoryName={matchedCategory?.name ?? null}
          showAllItems={showAllItems}
          unknownSlug={unknownSlug}
          onSelectCategoryRoute={handleSelectCategoryRoute}
          initialSearchQuery={searchParams.get('q') ?? ''}
        />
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
