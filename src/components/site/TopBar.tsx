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
      <header className="bg-[#06231f]/[0.96] backdrop-blur border-b-2 border-[#f97316] px-[14px] py-[10px]">
        <div className="max-w-[980px] mx-auto flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-display font-black text-[20px] tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {firstWord.toUpperCase()} <span className="text-[#fb923c]">{restWords.toUpperCase()}</span>
          </Link>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open cart with ${totalCount} items`}
            className="inline-flex items-center gap-1.5 bg-[#f97316] hover:bg-[#fb923c] text-white font-extrabold text-[15px] px-[14px] py-[9px] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Cart</span>
            <b className="bg-white text-[#c2410c] rounded-full px-[7px] py-[1px] ml-0.5 text-xs font-black tabular-nums">
              {totalCount}
            </b>
          </button>
        </div>
      </header>

      {showSectionNav && (
        <nav
          aria-label="Primary navigation"
          className="bg-[#08302a] border-b border-[#0e5a4d]/40 flex items-center justify-start sm:justify-center gap-1.5 sm:gap-2 px-3 py-2 sm:py-[10px] overflow-x-auto no-scrollbar"
        >
          <a
            href="#home"
            className="bg-[#0b453c] hover:bg-[#0e5a4d] active:bg-[#f97316] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Home
          </a>
          <a
            href="#menu"
            className="bg-[#0b453c] hover:bg-[#0e5a4d] active:bg-[#f97316] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Menu
          </a>
          <a
            href="#deals"
            className="bg-[#0b453c] hover:bg-[#0e5a4d] active:bg-[#f97316] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Deals
          </a>
          <a
            href="#contact"
            className="bg-[#0b453c] hover:bg-[#0e5a4d] active:bg-[#f97316] text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Contact
          </a>
          <Link
            to="/track"
            className="bg-[#0b453c] hover:bg-[#0e5a4d] active:bg-[#f97316] text-[#fb923c] px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-[13px] sm:text-[14px] font-bold transition-colors whitespace-nowrap shrink-0"
          >
            Track Order
          </Link>
        </nav>
      )}
    </div>
  );
}
