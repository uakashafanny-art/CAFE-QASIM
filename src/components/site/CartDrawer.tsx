import { useEffect } from 'react';
import { Trash2, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { formatRs } from '../../lib/format';
import type { Settings } from '../../types/db';
import { FoodImage } from './FoodImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: Settings;
}

export function CartDrawer({ open, onClose, settings }: CartDrawerProps) {
  const { items, subtotal, setQty, removeItem } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const deliveryFee = items.length > 0 ? settings.delivery_fee : 0;
  const total = subtotal + deliveryFee;

  return (
    <div
      className="fixed inset-0 z-[85] bg-[var(--overlay-bg)] flex items-end justify-center sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Aap Ka Cart"
        className="bg-[var(--surface)] text-[var(--text)] w-full max-w-[560px] max-h-[92vh] overflow-auto rounded-t-[24px] sm:rounded-[24px] p-[18px] shadow-2xl animate-sheet-up"
      >
        <h3 className="text-[24px] font-bold text-[var(--text)]">Aap Ka Cart</h3>
        <p className="text-[var(--muted)] text-sm mt-[7px] mb-[14px] leading-[1.55]">
          Quantity badlein ya item hatayein, phir Cash on Delivery checkout par jayein.
        </p>

        {items.length === 0 ? (
          <div className="text-center py-[34px] px-[10px] text-[var(--muted)] leading-[1.7]">
            <ShoppingBag className="w-10 h-10 text-[var(--muted)] mx-auto mb-3 opacity-75" />
            <p className="text-[var(--soft)] font-bold">Cart khaali hai</p>
            <p className="text-xs text-[var(--muted)] mt-1">Menu se kuch add karein.</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-bold text-sm px-5 py-2.5 rounded-full cursor-pointer"
            >
              Menu Dekhein
            </button>
          </div>
        ) : (
          <>
            <div className="max-h-[45vh] overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-[11px] bg-[var(--citem-bg)] rounded-[15px] p-[10px] mb-[11px]"
                >
                  <div className="w-[58px] h-[58px] rounded-[11px] overflow-hidden shrink-0">
                    <FoodImage src={item.image_url} alt={item.name} className="w-[58px] h-[58px] object-cover block" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-[14.5px] font-bold text-[var(--text)] truncate">{item.name}</h4>
                    <div className="text-[var(--price)] text-[13.5px] font-extrabold tabular-nums mt-0.5">
                      {formatRs(item.rate)} × {item.qty} = {formatRs(item.rate * item.qty)}
                    </div>
                  </div>
                  <div className="flex items-center gap-[9px] shrink-0 ml-auto">
                    <button
                      type="button"
                      onClick={() => setQty(item.key, item.qty - 1)}
                      aria-label={`Decrease ${item.name} quantity`}
                      className="w-[31px] h-[31px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[17px] font-black cursor-pointer"
                    >
                      −
                    </button>
                    <b className="w-5 text-center text-sm font-black tabular-nums">{item.qty}</b>
                    <button
                      type="button"
                      onClick={() => setQty(item.key, item.qty + 1)}
                      aria-label={`Increase ${item.name} quantity`}
                      className="w-[31px] h-[31px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[17px] font-black cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-[var(--dashed-border)] mt-1.5 pt-3 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-[var(--soft)]">
                <span>Subtotal</span>
                <span>{formatRs(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[var(--soft)]">
                <span>Delivery Fee</span>
                <span>{deliveryFee === 0 ? 'Free' : formatRs(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-[19px] font-black text-[var(--text)] py-2">
                <span>Total (COD)</span>
                <span className="text-[var(--price)]">{formatRs(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/checkout');
              }}
              className="w-full bg-[var(--success)] hover:bg-[var(--success-hover)] text-[var(--success-fg)] font-black text-[17px] p-4 rounded-[15px] transition-colors cursor-pointer"
            >
              Order Karein (COD) — {formatRs(total)}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full text-[var(--muted)] hover:text-[var(--text)] p-[13px] text-[15px] font-bold cursor-pointer"
        >
          Band karein ✕
        </button>
      </div>
    </div>
  );
}
