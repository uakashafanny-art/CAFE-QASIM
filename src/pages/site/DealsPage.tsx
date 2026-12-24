import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CartDrawer } from '../../components/site/CartDrawer';
import { DealsSection } from '../../components/site/DealsSection';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { ItemModal, type ModalProduct } from '../../components/site/ItemModal';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS, resolveDealImage } from '../../data/seedData';
import { useDeals, useSettings } from '../../hooks/useMenu';
import type { Deal } from '../../types/db';

export default function DealsPage() {
  const { data: dealsData, isLoading: dealsLoading, error: dealsError, refetch: refetchDeals } = useDeals();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  const { addItem } = useCart();
  const { showToast } = useToast();

  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ModalProduct | null>(null);

  useEffect(() => {
    document.title = `Khaas Deals — ${settings.cafe_name}`;
  }, [settings.cafe_name]);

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
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-16 transition-colors">
      <TopBar cafeName={settings.cafe_name} />

      <main className="max-w-[1280px] mx-auto">
        <div className="px-4 sm:px-5 pt-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Home par Wapas Jayein</span>
          </Link>
        </div>

        <DealsSection
          deals={dealsData ?? []}
          settings={settings}
          loading={dealsLoading}
          error={dealsError instanceof Error ? dealsError.message : null}
          headingAs="h1"
          onRetry={() => refetchDeals()}
          onOpenDeal={handleOpenDeal}
          onQuickAdd={handleQuickAddDeal}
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
