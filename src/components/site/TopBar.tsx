import React, { useEffect, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useMagneticButton } from '../../lib/motion';
import { OdometerNumber } from '../ui/OdometerNumber';
import { ThemeToggleButton } from '../ui/ThemeToggleButton';

interface TopBarProps {
  cafeName: string;
  onOpenCart: () => void;
  showSectionNav?: boolean;
}

export function TopBar({ cafeName, onOpenCart, showSectionNav = true }: TopBarProps) {
  const { totalCount } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  const [pop, setPop] = useState(false);
  const cartMagnetic = useMagneticButton<HTMLButtonElement>(3);
  const parts = cafeName.trim().split(/\s+/);
  const firstWord = parts[0] ?? 'CAFE';
  const restWords = parts.slice(1).join(' ') || 'QASIM';

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    if (isHome) {
      const el = document.getElementById(targetId);
      if (el) {
        const stickyEl = document.querySelector<HTMLElement>('.sticky');
        const stickyHeight = stickyEl ? stickyEl.getBoundingClientRect().height : 136;
        const top = Math.max(
          0,
          Math.round(el.getBoundingClientRect().top + window.scrollY - stickyHeight - 12)
        );
        window.scrollTo({ top, behavior: 'smooth' });
        window.history.pushState(null, '', `#${targetId}`);
      }
    } else {
      navigate(`/#${targetId}`);
    }
  };

  useEffect(() => {
    if (totalCount === 0) return;
    setPop(true);
    const t = window.setTimeout(() => setPop(false), 380);
    return () => window.clearTimeout(t);
  }, [totalCount]);

  return (
    <div className="sticky top-0 z-50 bg-[var(--topbar-bg)] shadow-[var(--topbar-shadow)]">
      <header className="bg-[var(--topbar-bg)] border-b-2 border-[var(--accent)] shadow-[var(--topbar-shadow)] px-2.5 min-[400px]:px-3 sm:px-5 py-[10px] transition-colors">
        <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-1.5 min-[400px]:gap-2 sm:gap-3">
          <Link
            to="/"
            className="font-display font-black text-[16px] min-[400px]:text-[18px] sm:text-[21px] tracking-tight text-[var(--text)] whitespace-nowrap shrink-0"
          >
            {firstWord.toUpperCase()} <span className="text-[var(--accent-light)]">{restWords.toUpperCase()}</span>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggleButton />

            <button
              ref={cartMagnetic.ref}
              type="button"
              onClick={onOpenCart}
              onPointerMove={cartMagnetic.onPointerMove}
              onPointerLeave={cartMagnetic.onPointerLeave}
              aria-label={`Open cart with ${totalCount} items`}
              className="cq-btn-squash min-h-[44px] inline-flex items-center gap-1 min-[400px]:gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-extrabold text-[13px] min-[400px]:text-[13.5px] sm:text-[15px] px-2.5 min-[400px]:px-3 sm:px-[14px] py-[7px] min-[400px]:py-[8px] sm:py-[9px] rounded-full transition-[transform,background-color] duration-200 cursor-pointer whitespace-nowrap shrink-0"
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
            </button>
          </div>
        </div>
      </header>

      {showSectionNav && (
        <nav
          aria-label="Primary navigation"
          className="bg-[var(--surface)] border-b border-[var(--border)] flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:py-[10px] overflow-x-auto no-scrollbar transition-colors"
        >
          <a
            href={isHome ? '#home' : '/#home'}
            onClick={(e) => handleAnchorClick(e, 'home')}
            className="min-h-[44px] inline-flex items-center bg-[var(--surface-2)] text-[var(--nav-text)] hover:opacity-90 active:bg-[var(--accent-strong)] active:text-white px-3.5 sm:px-4 py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Home
          </a>
          <a
            href={isHome ? '#menu' : '/#menu'}
            onClick={(e) => handleAnchorClick(e, 'menu')}
            className="min-h-[44px] inline-flex items-center bg-[var(--surface-2)] text-[var(--nav-text)] hover:opacity-90 active:bg-[var(--accent-strong)] active:text-white px-3.5 sm:px-4 py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Menu
          </a>
          <a
            href={isHome ? '#deals' : '/#deals'}
            onClick={(e) => handleAnchorClick(e, 'deals')}
            className="min-h-[44px] inline-flex items-center bg-[var(--surface-2)] text-[var(--nav-text)] hover:opacity-90 active:bg-[var(--accent-strong)] active:text-white px-3.5 sm:px-4 py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Deals
          </a>
          <a
            href={isHome ? '#contact' : '/#contact'}
            onClick={(e) => handleAnchorClick(e, 'contact')}
            className="min-h-[44px] inline-flex items-center bg-[var(--surface-2)] text-[var(--nav-text)] hover:opacity-90 active:bg-[var(--accent-strong)] active:text-white px-3.5 sm:px-4 py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Contact
          </a>
          <Link
            to="/rewards"
            className="min-h-[44px] inline-flex items-center bg-[var(--surface-2)] text-[var(--nav-text)] border border-[var(--accent)]/25 hover:opacity-90 active:bg-[var(--accent-strong)] active:text-white px-3.5 sm:px-4 py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Rewards
          </Link>
          <Link
            to="/track"
            className="min-h-[44px] inline-flex items-center bg-[var(--surface-2)] text-[var(--price)] border border-[var(--accent)]/35 hover:opacity-90 active:bg-[var(--accent-strong)] active:text-white px-3.5 sm:px-4 py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Track Order
          </Link>
          <Link
            to="/orders"
            className="min-h-[44px] inline-flex items-center bg-[var(--surface-2)] text-[var(--nav-text)] border border-[var(--border)] hover:opacity-90 active:bg-[var(--accent-strong)] active:text-white px-3.5 sm:px-4 py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Order History
          </Link>
        </nav>
      )}
    </div>
  );
}
