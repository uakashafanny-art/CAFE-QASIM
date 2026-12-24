import { useEffect, useState } from 'react';
import { resolveMenuItemImage } from '../../data/seedData';
import { parseSizeVariant, type ProductSizeVariantOption } from '../../lib/customerHelpers';
import { formatRs } from '../../lib/format';
import { getOrderRules } from '../../lib/orderRules';
import type { Settings } from '../../types/db';
import { ActionProgressButton } from '../ui/ActionProgressButton';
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
  variants?: ProductSizeVariantOption[];
}

interface ItemModalProps {
  product: ModalProduct | null;
  settings?: Settings;
  onClose: () => void;
  onAdd: (product: ModalProduct, qty: number) => void;
}

export function ItemModal({ product, settings, onClose, onAdd }: ItemModalProps) {
  const [qty, setQty] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);

  useEffect(() => {
    setQty(1);
    setSelectedVariantId(product?.id ?? null);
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

  const variants = product.type === 'item' ? (product.variants ?? []) : [];
  const hasVariants = variants.length > 1;
  const activeVariant = hasVariants
    ? variants.find((v) => v.item.id === selectedVariantId) ??
      variants.find((v) => v.item.id === product.id) ??
      variants[0]
    : null;

  const activeProduct: ModalProduct = activeVariant
    ? {
        type: 'item',
        id: activeVariant.item.id,
        name: activeVariant.item.name,
        description: activeVariant.item.description ?? product.description,
        rate: activeVariant.item.rate,
        categoryLabel: activeVariant.item.category_name || product.categoryLabel,
        image_url: resolveMenuItemImage(activeVariant.item) ?? product.image_url,
        is_available: activeVariant.item.is_available,
        variants,
      }
    : product;

  const parsedSize = activeProduct.type === 'item' ? parseSizeVariant(activeProduct.name) : null;
  const rules = getOrderRules(settings);
  const currentTotal = activeProduct.rate * qty;
  const belowMinOrder = activeProduct.is_available && currentTotal < rules.minOrder;
  const remainingForMin = Math.max(0, rules.minOrder - currentTotal);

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
            src={activeProduct.image_url}
            alt={activeProduct.name}
            width={560}
            height={270}
            eager
            className={`w-full h-[270px] object-cover block ${!activeProduct.is_available ? 'grayscale' : ''}`}
          />
          {!activeProduct.is_available && (
            <span className="absolute top-3 left-3 bg-[var(--danger)] text-white text-xs font-black px-3 py-1 rounded-full">
              Khatam
            </span>
          )}
        </div>

        <div className="p-[18px]">
          <h3 id="item-modal-title" className="text-[24px] font-bold text-[var(--text)] leading-tight">
            {activeProduct.name}
          </h3>

          <p className="text-[var(--muted)] text-sm mt-[7px] mb-[14px] leading-[1.55]">
            {activeProduct.description || 'Taza aur garam tayyar kiya gaya Cafe Qasim ka zaiqa.'}
          </p>

          {hasVariants && (
            <div
              className="mb-3.5 grid grid-cols-2 gap-2"
              role="group"
              aria-label={`Size chunein for ${parsedSize?.baseName ?? activeProduct.name}`}
            >
              {variants.map((v) => {
                const isSelected = v.item.id === activeProduct.id;
                return (
                  <button
                    key={v.item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedVariantId(v.item.id)}
                    className={`cq-btn-squash min-h-[48px] px-3 py-2 rounded-[13px] border-2 text-left transition-colors cursor-pointer tabular-nums ${
                      isSelected
                        ? 'bg-[var(--surface-2)] border-[var(--accent-strong)] text-[var(--nav-text)]'
                        : 'bg-[var(--input-bg)] border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent-strong)]/50'
                    }`}
                  >
                    <span className="block text-xs font-extrabold leading-tight">
                      {v.label} {!v.item.is_available ? '• Khatam' : ''}
                    </span>
                    <span className="block text-sm font-black text-[var(--price)] mt-0.5">
                      {formatRs(v.item.rate)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-[21px] font-black text-[var(--price)] tabular-nums">
              {formatRs(activeProduct.rate)}
            </span>
            <span className="text-[13px] font-semibold text-[var(--note)]">
              {activeProduct.categoryLabel}
            </span>
          </div>

          <div className="flex items-center justify-center gap-4 my-[14px]">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="cq-btn-squash w-[46px] h-[46px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[24px] font-black cursor-pointer"
            >
              −
            </button>
            <b className="text-[22px] min-w-[34px] text-center tabular-nums">{qty}</b>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(50, q + 1))}
              aria-label="Increase quantity"
              className="cq-btn-squash w-[46px] h-[46px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[24px] font-black cursor-pointer"
            >
              +
            </button>
          </div>

          {belowMinOrder && (
            <div className="mb-3 rounded-xl bg-[var(--warning-soft)] border border-[var(--warning-border)] px-3 py-2 text-xs font-bold text-[var(--warning-text)] text-center tabular-nums">
              Minimum order {formatRs(rules.minOrder)} hai — direct WhatsApp ke liye quantity barhayein ({formatRs(remainingForMin)} aur) ya Cart mein add karein.
            </div>
          )}

          <div className="space-y-2.5">
            <ActionProgressButton
              magnetic
              disabled={!activeProduct.is_available}
              onAction={() => onAdd(activeProduct, qty)}
              idleContent={
                activeProduct.is_available
                  ? `Cart Mein Add Karein — ${formatRs(currentTotal)}`
                  : 'Abhi Khatam Hai'
              }
              className="w-full min-h-[52px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-[17px] p-4 rounded-[15px] cursor-pointer disabled:cursor-not-allowed inline-flex items-center justify-center"
            />

            <WhatsAppItemButton
              variant="modal"
              settings={settings}
              unavailable={!activeProduct.is_available}
              onAddBelowMin={() => onAdd(activeProduct, qty)}
              product={{
                type: activeProduct.type,
                id: activeProduct.id,
                name: parsedSize ? parsedSize.baseName : activeProduct.name,
                sizeLabel: activeVariant?.label ?? parsedSize?.size,
                unitRate: activeProduct.rate,
                qty,
                categoryLabel: activeProduct.categoryLabel,
                imageUrl: activeProduct.image_url,
              }}
            />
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
