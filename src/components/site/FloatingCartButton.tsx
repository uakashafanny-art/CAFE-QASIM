import { ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatRs } from '../../lib/format';

export function FloatingCartButton({ onOpenCart }: { onOpenCart: () => void }) {
  const { totalCount, subtotal } = useCart();

  if (totalCount === 0) return null;

  return (
    <button
      type="button"
      onClick={onOpenCart}
      aria-label={`Open cart, ${totalCount} items, subtotal ${formatRs(subtotal)}`}
      className="fixed right-[14px] bottom-4 z-[60] inline-flex items-center gap-2 bg-[var(--success)] hover:bg-[var(--success-hover)] text-[var(--success-fg)] font-black text-sm sm:text-base px-5 py-[15px] rounded-full shadow-[var(--fab-shadow)] animate-fab-pulse transition-colors cursor-pointer tabular-nums"
    >
      <ShoppingCart className="w-5 h-5" />
      <span>{totalCount} items</span>
      <span aria-hidden="true">·</span>
      <span>{formatRs(subtotal)}</span>
    </button>
  );
}
