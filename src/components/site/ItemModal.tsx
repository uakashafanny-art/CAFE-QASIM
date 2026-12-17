import { useEffect, useState } from 'react';
import { formatRs } from '../../lib/format';
import { FoodImage } from './FoodImage';

export interface ModalProduct {
  type: 'item' | 'deal';
  id: number;
  name: string;
  description: string | null;
  rate: number;
  categoryLabel: string;
  image_url: string | null;
  is_available: boolean;
}

interface ItemModalProps {
  product: ModalProduct | null;
  onClose: () => void;
  onAdd: (product: ModalProduct, qty: number) => void;
}

export function ItemModal({ product, onClose, onAdd }: ItemModalProps) {
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setQty(1);
  }, [product?.type, product?.id]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/75 flex items-end sm:items-center justify-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-modal-title"
        className="bg-[#08302a] w-full max-w-[540px] max-h-[92vh] overflow-auto rounded-t-[24px] sm:rounded-[24px] border border-[#0e5a4d] animate-sheet-up"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden">
          <FoodImage
            src={product.image_url}
            alt={product.name}
            eager
            className={`w-full h-full object-cover ${!product.is_available ? 'grayscale' : ''}`}
          />
          {!product.is_available && (
            <span className="absolute top-3 left-3 bg-[#ef4444] text-white text-xs font-black px-3 py-1 rounded-full">
              Khatam
            </span>
          )}
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 id="item-modal-title" className="text-2xl font-black text-white">
              {product.name}
            </h3>
            <span className="text-xs font-bold text-[#8fc7b8] shrink-0 pt-1.5">
              {product.categoryLabel}
            </span>
          </div>

          <p className="text-[#a7d8cb] text-sm mt-2 leading-relaxed">
            {product.description || 'Taza aur garam tayyar kiya gaya Cafe Qasim ka zaiqa.'}
          </p>

          <div className="mt-4 text-xl font-black text-[#fb923c] tabular-nums">
            {formatRs(product.rate)}
          </div>

          <div className="flex items-center justify-center gap-5 my-4">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-11 h-11 rounded-full bg-[#0e5a4d] hover:bg-[#147464] text-white text-2xl font-black cursor-pointer"
            >
              −
            </button>
            <span className="text-2xl font-black tabular-nums min-w-[2.5rem] text-center">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(20, q + 1))}
              aria-label="Increase quantity"
              className="w-11 h-11 rounded-full bg-[#0e5a4d] hover:bg-[#147464] text-white text-2xl font-black cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={!product.is_available}
            onClick={() => onAdd(product, qty)}
            className="w-full bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black text-base py-4 rounded-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {product.is_available
              ? `Cart Mein Add Karein — ${formatRs(product.rate * qty)}`
              : 'Abhi Khatam Hai'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full text-[#a7d8cb] hover:text-white py-3 text-sm font-bold cursor-pointer mt-1"
          >
            Band karein ✕
          </button>
        </div>
      </div>
    </div>
  );
}
