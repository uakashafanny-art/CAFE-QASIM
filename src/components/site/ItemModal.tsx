import { useEffect, useState } from 'react';
import { parseSizeVariant } from '../../lib/customerHelpers';
import { formatRs } from '../../lib/format';
import type { Settings } from '../../types/db';
import { FoodImage } from './FoodImage';
import { WhatsAppItemButton } from './WhatsAppItemButton';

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
  settings?: Settings;
  onClose: () => void;
  onAdd: (product: ModalProduct, qty: number) => void;
}

export function ItemModal({ product, settings, onClose, onAdd }: ItemModalProps) {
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
      className="fixed inset-0 z-[80] bg-[var(--overlay-bg)] flex items-end justify-center sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="item-modal-title"
        className="bg-[var(--surface)] text-[var(--text)] w-full max-w-[560px] max-h-[92vh] overflow-auto rounded-t-[24px] sm:rounded-[24px] shadow-2xl animate-sheet-up"
      >
        <div className="relative h-[270px] w-full overflow-hidden">
          <FoodImage
            src={product.image_url}
            alt={product.name}
            width={560}
            height={270}
            eager
            className={`w-full h-[270px] object-cover block ${!product.is_available ? 'grayscale' : ''}`}
          />
          {!product.is_available && (
            <span className="absolute top-3 left-3 bg-[var(--danger)] text-white text-xs font-black px-3 py-1 rounded-full">
              Khatam
            </span>
          )}
        </div>

        <div className="p-[18px]">
          <h3 id="item-modal-title" className="text-[24px] font-bold text-[var(--text)] leading-tight">
            {product.name}
          </h3>

          <p className="text-[var(--muted)] text-sm mt-[7px] mb-[14px] leading-[1.55]">
            {product.description || 'Taza aur garam tayyar kiya gaya Cafe Qasim ka zaiqa.'}
          </p>

          <div className="flex items-center justify-between">
            <span className="text-[21px] font-black text-[var(--price)] tabular-nums">
              {formatRs(product.rate)}
            </span>
            <span className="text-[13px] font-semibold text-[var(--note)]">
              {product.categoryLabel}
            </span>
          </div>

          <div className="flex items-center justify-center gap-4 my-[14px]">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="w-[46px] h-[46px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[24px] font-black cursor-pointer"
            >
              −
            </button>
            <b className="text-[22px] min-w-[34px] text-center tabular-nums">{qty}</b>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Increase quantity"
              className="w-[46px] h-[46px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[24px] font-black cursor-pointer"
            >
              +
            </button>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!product.is_available}
              onClick={() => onAdd(product, qty)}
              className="w-full min-h-[52px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-[17px] p-4 rounded-[15px] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              {product.is_available
                ? `Cart Mein Add Karein — ${formatRs(product.rate * qty)}`
                : 'Abhi Khatam Hai'}
            </button>

            {(() => {
              const parsedSize = product.type === 'item' ? parseSizeVariant(product.name) : null;
              return (
                <WhatsAppItemButton
                  variant="modal"
                  settings={settings}
                  unavailable={!product.is_available}
                  product={{
                    type: product.type,
                    id: product.id,
                    name: parsedSize ? parsedSize.baseName : product.name,
                    sizeLabel: parsedSize?.size,
                    unitRate: product.rate,
                    qty,
                    categoryLabel: product.categoryLabel,
                    imageUrl: product.image_url,
                  }}
                />
              );
            })()}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[44px] text-[var(--muted)] hover:text-[var(--text)] p-[13px] text-[15px] font-bold cursor-pointer mt-1"
          >
            Band karein ✕
          </button>
        </div>
      </div>
    </div>
  );
}
