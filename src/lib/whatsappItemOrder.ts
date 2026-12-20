import { DEFAULT_WA_PHONE, normalizeWaPhone } from './customerHelpers';
import { formatRs } from './format';
import { getOrderRules } from './orderRules';
import type { Settings } from '../types/db';

export const DEFAULT_PUBLIC_ORIGIN = 'https://cafe-qasim.uakashahassan.workers.dev';

export interface ItemWhatsAppOrderInput {
  type: 'item' | 'deal';
  id: number;
  name: string;
  unitRate: number;
  qty?: number;
  sizeLabel?: string | null;
  categoryLabel?: string | null;
  imageUrl?: string | null;
}

export function resolveCafeWhatsAppPhone(
  settings?: Partial<Pick<Settings, 'phone_1'>> | null
): string {
  const raw = settings?.phone_1?.trim() ?? '';
  if (!raw) return DEFAULT_WA_PHONE;
  return normalizeWaPhone(raw);
}

export function resolveShareBaseOrigin(baseOrigin?: string): string {
  const origin =
    baseOrigin?.trim() ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_PUBLIC_ORIGIN);
  return origin.replace(/\/+$/, '');
}

export function buildItemShareUrl(
  type: 'item' | 'deal',
  id: number,
  baseOrigin?: string
): string {
  const origin = resolveShareBaseOrigin(baseOrigin);
  const cleanId = Math.max(1, Math.round(Number(id) || 1));
  return `${origin}/share/${type === 'deal' ? 'deal' : 'item'}/${cleanId}`;
}

export function resolveAbsoluteImageUrl(
  rawUrl?: string | null,
  baseOrigin?: string
): string | null {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return null;

  const cleanOrigin = resolveShareBaseOrigin(baseOrigin);
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${cleanOrigin}${cleanPath}`;
}

export function buildItemWhatsAppMessage(
  input: ItemWhatsAppOrderInput,
  settings?: Partial<Settings> | null,
  baseOrigin?: string
): {
  message: string;
  belowMinOrder: boolean;
  minOrder: number;
  remainingForMin: number;
  subtotal: number;
  absoluteImageUrl: string | null;
  shareUrl: string;
} {
  const cafeName = settings?.cafe_name?.trim() || 'Cafe Qasim';
  const qty = Math.max(1, Math.round(Number(input.qty) || 1));
  const unitRate = Math.max(0, Math.round(Number(input.unitRate) || 0));
  const subtotal = unitRate * qty;
  const rules = getOrderRules(settings);
  const remainingForMin = Math.max(0, rules.minOrder - subtotal);
  const belowMinOrder = remainingForMin > 0;
  const absoluteImageUrl = resolveAbsoluteImageUrl(input.imageUrl, baseOrigin);
  const shareUrl = buildItemShareUrl(input.type, input.id, baseOrigin);

  const lines: string[] = [
    `Assalam-o-Alaikum ${cafeName}! Mujhe ye order karna hai:`,
    '',
    `• Item: ${input.name.trim()}`,
  ];

  if (input.sizeLabel?.trim()) {
    lines.push(`• Size: ${input.sizeLabel.trim()}`);
  }
  lines.push(`• Quantity: ${qty}`);
  lines.push(
    qty > 1
      ? `• Price: ${formatRs(subtotal)} (${formatRs(unitRate)} × ${qty})`
      : `• Price: ${formatRs(subtotal)}`
  );
  lines.push(
    `• Category: ${input.categoryLabel?.trim() || (input.type === 'deal' ? 'Khaas Deal' : 'Menu')}`
  );

  lines.push('');
  lines.push(`Delivery: ${rules.deliveryFeeLabel}`);
  if (belowMinOrder) {
    lines.push(
      `Note: Minimum order ${formatRs(rules.minOrder)} hai — main mazeed ${formatRs(
        remainingForMin
      )} ke items add kar sakta/sakti hoon.`
    );
  }
  lines.push('');
  lines.push(shareUrl);

  return {
    message: lines.join('\n'),
    belowMinOrder,
    minOrder: rules.minOrder,
    remainingForMin,
    subtotal,
    absoluteImageUrl,
    shareUrl,
  };
}

export function buildItemWhatsAppWaMeUrl(
  input: ItemWhatsAppOrderInput,
  settings?: Partial<Settings> | null,
  baseOrigin?: string
): {
  waUrl: string;
  message: string;
  belowMinOrder: boolean;
  minOrder: number;
  remainingForMin: number;
  absoluteImageUrl: string | null;
  shareUrl: string;
} {
  const phone = resolveCafeWhatsAppPhone(settings);
  const built = buildItemWhatsAppMessage(input, settings, baseOrigin);
  return {
    waUrl: `https://wa.me/${phone}?text=${encodeURIComponent(built.message)}`,
    message: built.message,
    belowMinOrder: built.belowMinOrder,
    minOrder: built.minOrder,
    remainingForMin: built.remainingForMin,
    absoluteImageUrl: built.absoluteImageUrl,
    shareUrl: built.shareUrl,
  };
}
