import { useEffect, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useMagneticButton } from '../../lib/motion';
import { OdometerNumber } from '../ui/OdometerNumber';
import { ThemeToggleButton } from '../ui/ThemeToggleButton';

interface TopBarProps {
  cafeName: string;
  onOpenCart?: () => void;
  showSectionNav?: boolean;
}

export function TopBar({ cafeName, showSectionNav = true }: TopBarProps) {
  const { totalCount } = useCart();
  const location = useLocation();
  const [pop, setPop] = useState(false);
  const cartMagnetic = useMagneticButton<HTMLAnchorElement>(3);
  const parts = cafeName.trim().split(/\s+/);
  const firstWord = parts[0] ?? 'CAFE';
  const restWords = parts.slice(1).join(' ') || 'QASIM';

  useEffect(() => {
    if (totalCount === 0) return;
    setPop(true);
    const t = window.setTimeout(() => setPop(false), 380);
    return () => window.clearTimeout(t);
  }, [totalCount]);

  const isMenuActive =
    location.pathname === '/menu' || location.pathname.startsWith('/menu/');
  const isOrdersActive =
    location.pathname === '/orders' || location.pathname === '/order-history';

  const navLinkClass = (active: boolean) =>
    `min-h-[40px] inline-flex items-center px-3.5 py-1.5 rounded-full text-[13.5px] font-bold transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'bg-[var(--accent-strong)] text-white shadow-sm'
        : 'bg-[var(--surface-2)] text-[var(--nav-text)] hover:opacity-85'
    }`;

  return (
    <div className="sticky top-0 z-50 bg-[var(--topbar-bg)] shadow-[var(--topbar-shadow)]">
      <header className="bg-[var(--topbar-bg)] border-b-2 border-[var(--accent)] px-3 sm:px-5 py-2 transition-colors">
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
          <Link
            to="/"
            className="font-display font-black text-[17px] min-[400px]:text-[19px] sm:text-[21px] tracking-tight text-[var(--text)] whitespace-nowrap shrink-0"
          >
            {firstWord.toUpperCase()} <span className="text-[var(--accent-light)]">{restWords.toUpperCase()}</span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggleButton />

            <Link
              ref={cartMagnetic.ref}
              to="/cart"
              onPointerMove={cartMagnetic.onPointerMove}
              onPointerLeave={cartMagnetic.onPointerLeave}
              aria-label={`Open cart page with ${totalCount} items`}
              data-testid="header-cart-link"
              className="cq-btn-squash min-h-[44px] inline-flex items-center gap-1 min-[400px]:gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-extrabold text-[13px] min-[400px]:text-[13.5px] sm:text-[15px] px-3 sm:px-[14px] py-[7px] sm:py-[8px] rounded-full transition-[transform,background-color] duration-200 whitespace-nowrap shrink-0"
            >
              <ShoppingCart className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />
              <span>Cart</span>
              <b
                className={`bg-white text-[var(--accent-dark)] rounded-full px-[6px] sm:px-[7px] py-[1px] ml-0.5 text-xs font-black tabular-nums ${
                  pop ? 'animate-badge-pop' : ''
                }`}
              >
                <OdometerNumber value={totalCount} />
              </b>
            </Link>
          </div>
        </div>
      </header>

      {showSectionNav && (
        <nav
          aria-label="Primary navigation"
          className="hidden sm:flex bg-[var(--surface)] border-b border-[var(--border)] items-center justify-center gap-2 px-4 py-2 overflow-x-auto no-scrollbar transition-colors"
        >
          <NavLink to="/" end className={({ isActive }) => navLinkClass(isActive)}>
            Home
          </NavLink>
          <Link to="/menu" className={navLinkClass(isMenuActive)}>
            Menu
          </Link>
          <NavLink to="/deals" className={({ isActive }) => navLinkClass(isActive)}>
            Deals
          </NavLink>
          <NavLink to="/contact" className={({ isActive }) => navLinkClass(isActive)}>
            Contact
          </NavLink>
          <NavLink to="/rewards" className={({ isActive }) => navLinkClass(isActive)}>
            Rewards
          </NavLink>
          <NavLink to="/track" className={({ isActive }) => navLinkClass(isActive)}>
            Track Order
          </NavLink>
          <Link to="/orders" className={navLinkClass(isOrdersActive)}>
            Order History
          </Link>
        </nav>
      )}
    </div>
  );
}
