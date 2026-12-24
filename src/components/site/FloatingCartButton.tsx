import { ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatRs } from '../../lib/format';
import { useMagneticButton } from '../../lib/motion';
import { OdometerNumber } from '../ui/OdometerNumber';

export function FloatingCartButton({ onOpenCart }: { onOpenCart: () => void }) {
  const { totalCount, subtotal } = useCart();
  const desktopMagnetic = useMagneticButton<HTMLButtonElement>(4);

  if (totalCount === 0) return null;

  return (
    <>
      {/* Mobile sticky bottom cart bar (safe-area aware, clears floating buttons) */}
      <div
        className="sm:hidden fixed inset-x-0 bottom-0 z-[60] px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[var(--bg)] via-[var(--bg)]/95 to-transparent pointer-events-none"
      >
        <button
          type="button"
          onClick={onOpenCart}
          aria-label={`Open cart, ${totalCount} items, subtotal ${formatRs(subtotal)}`}
          className="cq-btn-squash pointer-events-auto w-full min-h-[52px] inline-flex items-center justify-between gap-2 bg-[var(--success)] hover:bg-[var(--success-hover)] text-[var(--success-fg)] font-black text-[15px] px-4 py-3 rounded-2xl shadow-[var(--fab-shadow)] transition-transform cursor-pointer tabular-nums"
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <ShoppingCart className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span className="truncate inline-flex items-center gap-1">
              <OdometerNumber value={totalCount} /> <span>items •</span>{' '}
              <OdometerNumber value={subtotal} prefix="Rs " />
            </span>
          </span>
          <span className="shrink-0 bg-black/15 px-3 py-1 rounded-xl text-[13.5px] font-black whitespace-nowrap">
            Order Karein
          </span>
        </button>
      </div>

      {/* Desktop floating cart pill */}
      <button
        ref={desktopMagnetic.ref}
        type="button"
        onClick={onOpenCart}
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
    </>
  );
}
