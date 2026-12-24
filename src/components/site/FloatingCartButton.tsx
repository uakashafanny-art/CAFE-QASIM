import { ShoppingCart } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { formatRs } from '../../lib/format';
import { useMagneticButton } from '../../lib/motion';
import { OdometerNumber } from '../ui/OdometerNumber';

export function FloatingCartButton({ onOpenCart }: { onOpenCart?: () => void }) {
  const { totalCount, subtotal } = useCart();
  const desktopMagnetic = useMagneticButton<HTMLButtonElement>(4);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Cart & Checkout routes already show full cart/summary, and MobileBottomNav handles mobile <640px
  if (totalCount === 0 || pathname === '/cart' || pathname === '/checkout') {
    return null;
  }

  const handleClick = () => {
    if (onOpenCart) {
      onOpenCart();
    } else {
      navigate('/cart');
    }
  };

  return (
    <button
      ref={desktopMagnetic.ref}
      type="button"
      onClick={handleClick}
      onPointerMove={desktopMagnetic.onPointerMove}
      onPointerLeave={desktopMagnetic.onPointerLeave}
      aria-label={`Open cart, ${totalCount} items, subtotal ${formatRs(subtotal)}`}
      className="cq-btn-squash hidden sm:inline-flex fixed right-[18px] bottom-5 z-[60] min-h-[52px] items-center gap-2 bg-[var(--success)] hover:bg-[var(--success-hover)] text-[var(--success-fg)] font-black text-base px-5 py-[14px] rounded-full shadow-[var(--fab-shadow)] animate-fab-pulse transition-[transform,background-color] duration-200 cursor-pointer tabular-nums"
    >
      <ShoppingCart className="w-5 h-5" aria-hidden="true" />
      <span className="inline-flex items-center gap-1">
        <OdometerNumber value={totalCount} /> <span>items</span>
      </span>
      <span aria-hidden="true">•</span>
      <OdometerNumber value={subtotal} prefix="Rs " />
    </button>
  );
}
