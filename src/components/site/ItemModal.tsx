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
      className="fixed inset-0 z-[80] bg-black/[0.72] flex items-end justify-center sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-modal-title"
        className="bg-[#08302a] w-full max-w-[560px] max-h-[92vh] overflow-auto rounded-t-[24px] sm:rounded-[24px] animate-sheet-up"
      >
        <div className="relative h-[270px] w-full overflow-hidden">
          <FoodImage
            src={product.image_url}
            alt={product.name}
            eager
            className={`w-full h-[270px] object-cover block ${!product.is_available ? 'grayscale' : ''}`}
          />
          {!product.is_available && (
            <span className="absolute top-3 left-3 bg-[#ef4444] text-white text-xs font-black px-3 py-1 rounded-full">
              Khatam
            </span>
          )}
        </div>

        <div className="p-[18px]">
          <h3 id="item-modal-title" className="text-[24px] font-bold text-white leading-tight">
            {product.name}
          </h3>

          <p className="text-[#a7d8cb] text-sm mt-[7px] mb-[14px] leading-[1.55]">
            {product.description || 'Taza aur garam tayyar kiya gaya Cafe Qasim ka zaiqa.'}
          </p>

          <div className="flex items-center justify-between">
            <span className="text-[21px] font-black text-[#fdba74] tabular-nums">
              {formatRs(product.rate)}
            </span>
            <span className="text-[13px] font-semibold text-[#8fc7b8]">
              {product.categoryLabel}
            </span>
          </div>

          <div className="flex items-center justify-center gap-4 my-[14px]">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-[46px] h-[46px] rounded-full bg-[#0e5a4d] hover:bg-[#147464] text-white text-[24px] font-black cursor-pointer"
            >
              −
            </button>
            <b className="text-[22px] min-w-[34px] text-center tabular-nums">{qty}</b>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Increase quantity"
              className="w-[46px] h-[46px] rounded-full bg-[#0e5a4d] hover:bg-[#147464] text-white text-[24px] font-black cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={!product.is_available}
            onClick={() => onAdd(product, qty)}
            className="w-full bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black text-[17px] p-4 rounded-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {product.is_available
              ? `Cart Mein Add Karein — ${formatRs(product.rate * qty)}`
              : 'Abhi Khatam Hai'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full text-[#a7d8cb] hover:text-white p-[13px] text-[15px] font-bold cursor-pointer"
          >
            Band karein ✕
          </button>
        </div>
      </div>
    </div>
  );
}
