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
      className="fixed right-4 bottom-4 z-50 inline-flex items-center gap-2.5 bg-[#22c55e] hover:bg-[#16a34a] text-[#06231f] font-black text-sm sm:text-base px-5 py-3.5 rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.45)] transition-transform active:scale-95 cursor-pointer tabular-nums"
    >
      <ShoppingCart className="w-5 h-5" />
      <span>{totalCount} items</span>
      <span aria-hidden="true">·</span>
      <span>{formatRs(subtotal)}</span>
    </button>
  );
}
