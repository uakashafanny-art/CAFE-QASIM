import React, { useState } from 'react';
import { Loader2, MessageCircle } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { formatRs } from '../../lib/format';
import {
  shareOrOpenItemWhatsAppOrder,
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
  const [busy, setBusy] = useState(false);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (unavailable || busy) return;

    setBusy(true);
    try {
      const res = await shareOrOpenItemWhatsAppOrder(product, settings);
      if (res.method === 'cancelled') return;

      if (res.belowMinOrder) {
        showToast(
          `Minimum order ${formatRs(res.minOrder)} hai — WhatsApp message mein note shamil kar diya gaya hai.`,
          'info'
        );
      } else if (res.method === 'share') {
        showToast(`${product.name} tasveer ke saath share khul gaya!`, 'success');
      } else {
        showToast(`WhatsApp par ${product.name} order khul gaya!`, 'success');
      }
    } catch {
      showToast('WhatsApp kholne mein masla aaya, dobara koshish karein.', 'error');
    } finally {
      window.setTimeout(() => setBusy(false), 250);
    }
  };

  const sizeClass =
    variant === 'modal'
      ? 'w-full min-h-[48px] text-[15px] px-4 py-3.5 rounded-[15px]'
      : variant === 'compact'
        ? 'w-full min-h-[44px] text-[12.5px] px-3 py-2 rounded-[11px]'
        : 'w-full min-h-[44px] text-[13.5px] px-3.5 py-2 rounded-[11px]';

  return (
    <button
      type="button"
      disabled={unavailable || busy}
      onClick={handleClick}
      data-testid="item-whatsapp-btn"
      aria-label={`WhatsApp par ${product.name}${product.sizeLabel ? ` (${product.sizeLabel})` : ''} order karein`}
      className={`${sizeClass} inline-flex items-center justify-center gap-1.5 bg-[var(--success)] hover:bg-[var(--success-hover)] active:scale-[0.98] disabled:bg-[var(--surface-2)] disabled:text-[var(--muted)] disabled:opacity-60 text-[var(--success-fg)] font-black transition-all cursor-pointer disabled:cursor-not-allowed whitespace-nowrap`}
    >
      {busy ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          <span>Taiyar...</span>
        </>
      ) : (
        <>
          <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp par Order</span>
        </>
      )}
    </button>
  );
}
