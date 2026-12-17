import { ShoppingCart } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';

interface TopBarProps {
  cafeName: string;
  onOpenCart: () => void;
  showSectionNav?: boolean;
}

export function TopBar({ cafeName, onOpenCart, showSectionNav = true }: TopBarProps) {
  const { totalCount } = useCart();
  const parts = cafeName.trim().split(/\s+/);
  const firstWord = parts[0] ?? 'CAFE';
  const restWords = parts.slice(1).join(' ') || 'QASIM';

  return (
    <div className="sticky top-0 z-50">
      <header className="bg-[#06231f]/95 backdrop-blur border-b-2 border-[#f97316] px-4 py-2.5">
        <div className="max-w-[980px] mx-auto flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display font-black text-xl tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {firstWord.toUpperCase()} <span className="text-[#fb923c]">{restWords.toUpperCase()}</span>
          </Link>

          {showSectionNav && (
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 text-sm font-bold text-[#d7f0e8]"
            >
              <a href="/#home" className="hover:text-[#fb923c] transition-colors whitespace-nowrap">
                Home
              </a>
              <a href="/#menu" className="hover:text-[#fb923c] transition-colors whitespace-nowrap">
                Menu
              </a>
              <a href="/#deals" className="hover:text-[#fb923c] transition-colors whitespace-nowrap">
                Deals
              </a>
              <a href="/#contact" className="hover:text-[#fb923c] transition-colors whitespace-nowrap">
                Contact
              </a>
              <Link to="/track" className="hover:text-[#fb923c] transition-colors whitespace-nowrap">
                Track Order
              </Link>
            </nav>
          )}

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open cart with ${totalCount} items`}
            className="inline-flex items-center gap-2 bg-[#f97316] hover:bg-[#fb923c] text-white font-extrabold text-sm px-3.5 py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Cart</span>
            <span className="bg-white text-[#c2410c] rounded-full px-2 py-0.5 text-xs font-black tabular-nums">
              {totalCount}
            </span>
          </button>
        </div>
      </header>

      {showSectionNav && (
        <nav
          aria-label="Section quick links"
          className="md:hidden flex items-center justify-center gap-2 px-3 py-2 bg-[#08302a] border-b border-[#0e5a4d]"
        >
          <a
            href="#home"
            className="bg-[#0b453c] active:bg-[#f97316] text-white px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap"
          >
            Home
          </a>
          <a
            href="#menu"
            className="bg-[#0b453c] active:bg-[#f97316] text-white px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap"
          >
            Menu
          </a>
          <a
            href="#deals"
            className="bg-[#0b453c] active:bg-[#f97316] text-white px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap"
          >
            Deals
          </a>
          <a
            href="#contact"
            className="bg-[#0b453c] active:bg-[#f97316] text-white px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap"
          >
            Contact
          </a>
          <Link
            to="/track"
            className="bg-[#0b453c] active:bg-[#f97316] text-[#fb923c] px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap"
          >
            Track
          </Link>
        </nav>
      )}
    </div>
  );
}
