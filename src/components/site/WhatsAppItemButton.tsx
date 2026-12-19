import React from 'react';
import { MessageCircle } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { formatRs } from '../../lib/format';
import {
  buildItemWhatsAppWaMeUrl,
  type ItemWhatsAppOrderInput,
} from '../../lib/whatsappItemOrder';
import type { Settings } from '../../types/db';

interface WhatsAppItemButtonProps {
  product: ItemWhatsAppOrderInput;
  settings: Partial<Settings> | null | undefined;
  unavailable?: boolean;
  variant?: 'card' | 'compact' | 'modal';
}

export function WhatsAppItemButton({
  product,
  settings,
  unavailable = false,
  variant = 'card',
}: WhatsAppItemButtonProps) {
  const { showToast } = useToast();

  const built = buildItemWhatsAppWaMeUrl(product, settings);

  const sizeClass =
    variant === 'modal'
      ? 'w-full min-h-[48px] text-[15px] px-4 py-3.5 rounded-[15px]'
      : variant === 'compact'
        ? 'w-full min-h-[44px] text-[12.5px] px-3 py-2 rounded-[11px]'
        : 'w-full min-h-[44px] text-[13.5px] px-3.5 py-2 rounded-[11px]';

  const baseClass = `${sizeClass} inline-flex items-center justify-center gap-1.5 font-black transition-all whitespace-nowrap`;

  if (unavailable) {
    return (
      <button
        type="button"
        disabled
        data-testid="item-whatsapp-btn"
        aria-label={`WhatsApp par ${product.name}${product.sizeLabel ? ` (${product.sizeLabel})` : ''} order karein`}
        className={`${baseClass} bg-[var(--surface-2)] text-[var(--muted)] opacity-60 cursor-not-allowed`}
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>WhatsApp par Order</span>
      </button>
    );
  }

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.stopPropagation();
    if (built.belowMinOrder) {
      showToast(
        `Minimum order ${formatRs(built.minOrder)} hai — WhatsApp message mein note shamil kar diya gaya hai.`,
        'info'
      );
    } else {
      showToast(`WhatsApp par ${product.name} order khul raha hai!`, 'success');
    }
  };

  return (
    <a
      href={built.waUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleClick}
      data-testid="item-whatsapp-btn"
      aria-label={`WhatsApp par ${product.name}${product.sizeLabel ? ` (${product.sizeLabel})` : ''} order karein`}
      className={`${baseClass} bg-[var(--success)] hover:bg-[var(--success-hover)] active:scale-[0.98] text-[var(--success-fg)] cursor-pointer`}
    >
      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>WhatsApp par Order</span>
    </a>
  );
}
