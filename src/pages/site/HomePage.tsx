import { useState } from 'react';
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
import type { Deal, MenuItem } from '../../types/db';

export default function HomePage() {
  const { data: menuData, isLoading: menuLoading, error: menuError, refetch: refetchMenu } = useMenu();
  const { data: dealsData, isLoading: dealsLoading, error: dealsError, refetch: refetchDeals } = useDeals();
  const { data: settingsData } = useSettings();

  const settings = settingsData ?? SEED_SETTINGS;
  const { addItem } = useCart();
  const { showToast } = useToast();

  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ModalProduct | null>(null);

  const handleOpenMenuItem = (item: MenuItem) => {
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
  };

  const handleOpenDeal = (deal: Deal) => {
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
  };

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

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} />
      <main>
        <Hero settings={settings} />
        <Marquee settings={settings} />
        <MenuSection
          categories={menuData?.categories ?? []}
          items={menuData?.items ?? []}
          settings={settings}
          loading={menuLoading}
          error={menuError instanceof Error ? menuError.message : null}
          onRetry={() => refetchMenu()}
          onOpenItem={handleOpenMenuItem}
          onQuickAdd={handleQuickAddItem}
        />
        <DealsSection
          deals={dealsData ?? []}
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
        onClose={() => setSelectedProduct(null)}
        onAdd={handleModalAdd}
      />

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
