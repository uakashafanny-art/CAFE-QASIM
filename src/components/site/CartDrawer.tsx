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
      className="fixed inset-0 z-[85] bg-black/75 flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Aap Ka Cart"
        className="bg-[#08302a] w-full max-w-[540px] max-h-[90vh] overflow-auto rounded-t-[24px] sm:rounded-[24px] border border-[#0e5a4d] p-5 animate-sheet-up"
      >
        <h3 className="text-xl font-black text-white">Aap Ka Cart</h3>
        <p className="text-[#a7d8cb] text-sm mt-1 mb-4">
          Quantity badlein ya item hatayein, phir Order Karein par tap karein.
        </p>

        {items.length === 0 ? (
          <div className="text-center py-10 px-4">
            <ShoppingBag className="w-10 h-10 text-[#a7d8cb] mx-auto mb-3 opacity-75" />
            <p className="text-[#d7f0e8] font-bold">Cart khali hai</p>
            <p className="text-xs text-[#a7d8cb] mt-1">Menu se apni pasand ki dishes add karein.</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 bg-[#f97316] text-white font-bold text-sm px-5 py-2.5 rounded-full cursor-pointer"
            >
              Menu Dekhein
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-2.5 max-h-[45vh] overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center gap-3 bg-[#0a3a32] rounded-[15px] p-2.5 border border-[#0e5a4d]/50"
                >
                  <div className="w-14 h-14 rounded-[11px] overflow-hidden shrink-0">
                    <FoodImage src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-extrabold text-white truncate">{item.name}</h4>
                    <div className="text-[#fb923c] text-xs font-bold tabular-nums mt-0.5">
                      {formatRs(item.rate)} × {item.qty} = {formatRs(item.rate * item.qty)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQty(item.key, item.qty - 1)}
                      aria-label={`Decrease ${item.name} quantity`}
                      className="w-8 h-8 rounded-full bg-[#0e5a4d] hover:bg-[#147464] text-white font-black cursor-pointer"
                    >
                      −
                    </button>
                    <span className="w-6 text-center text-sm font-black tabular-nums">{item.qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty(item.key, item.qty + 1)}
                      aria-label={`Increase ${item.name} quantity`}
                      className="w-8 h-8 rounded-full bg-[#0e5a4d] hover:bg-[#147464] text-white font-black cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      aria-label={`Remove ${item.name}`}
                      className="p-1.5 text-[#a7d8cb] hover:text-[#ef4444] cursor-pointer ml-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-dashed border-[#2b7a68] mt-4 pt-3 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between text-[#d7f0e8]">
                <span>Subtotal</span>
                <span>{formatRs(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#d7f0e8]">
                <span>Delivery Fee</span>
                <span>{deliveryFee === 0 ? 'Free' : formatRs(deliveryFee)}</span>
              </div>
              <div className="flex justify-between text-lg font-black text-white pt-1">
                <span>Total (Cash on Delivery)</span>
                <span className="text-[#fb923c]">{formatRs(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('/checkout');
              }}
              className="w-full mt-4 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-base py-4 rounded-[15px] transition-colors cursor-pointer"
            >
              Order Karein — {formatRs(total)}
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full text-[#a7d8cb] hover:text-white py-3 text-sm font-bold cursor-pointer mt-1"
        >
          Band karein ✕
        </button>
      </div>
    </div>
  );
}
