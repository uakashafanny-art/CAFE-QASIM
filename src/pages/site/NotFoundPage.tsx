import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartDrawer } from '../../components/site/CartDrawer';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';

export default function NotFoundPage() {
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    document.title = 'Page Nahi Mila — Cafe Qasim';
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col pb-24 sm:pb-0 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} />

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-8 text-center shadow-[var(--card-shadow)]">
          <div className="text-5xl font-black text-[var(--accent-strong)] font-mono-num">404</div>
          <h1 className="text-2xl font-black text-[var(--text)] mt-2">Page Nahi Mila</h1>
          <p className="text-sm text-[var(--muted)] mt-2">
            Jo page aap dhoond rahe hain woh maujood nahi hai.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center justify-center bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-6 py-2.5 rounded-full transition-colors"
            >
              Home Par Jayein
            </Link>
            <Link
              to="/menu"
              className="min-h-[44px] inline-flex items-center justify-center bg-[var(--surface-2)] hover:opacity-90 border border-[var(--border)] text-[var(--text)] font-extrabold text-sm px-5 py-2.5 rounded-full transition-colors"
            >
              Menu Dekhein
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-[var(--muted)]">
            <Link to="/deals" className="hover:text-[var(--accent-strong)]">
              Deals
            </Link>
            <span aria-hidden="true">•</span>
            <Link to="/cart" className="hover:text-[var(--accent-strong)]">
              Cart
            </Link>
            <span aria-hidden="true">•</span>
            <Link to="/contact" className="hover:text-[var(--accent-strong)]">
              Contact
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
      <MobileBottomNav />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
