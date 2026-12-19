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

export function resolveAbsoluteImageUrl(
  rawUrl?: string | null,
  baseOrigin?: string
): string | null {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) return null;

  const origin =
    baseOrigin?.trim() ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_PUBLIC_ORIGIN);
  const cleanOrigin = origin.replace(/\/+$/, '');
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
} {
  const cafeName = settings?.cafe_name?.trim() || 'Cafe Qasim';
  const qty = Math.max(1, Math.round(Number(input.qty) || 1));
  const unitRate = Math.max(0, Math.round(Number(input.unitRate) || 0));
  const subtotal = unitRate * qty;
  const rules = getOrderRules(settings);
  const remainingForMin = Math.max(0, rules.minOrder - subtotal);
  const belowMinOrder = remainingForMin > 0;
  const absoluteImageUrl = resolveAbsoluteImageUrl(input.imageUrl, baseOrigin);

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
  if (absoluteImageUrl) {
    lines.push(`• Tasveer: ${absoluteImageUrl}`);
  }

  lines.push('');
  lines.push(`Delivery: ${rules.deliveryFeeLabel}`);
  if (belowMinOrder) {
    lines.push(
      `Note: Minimum order ${formatRs(rules.minOrder)} hai — main mazeed ${formatRs(
        remainingForMin
      )} ke items add kar sakta/sakti hoon.`
    );
  }

  return {
    message: lines.join('\n'),
    belowMinOrder,
    minOrder: rules.minOrder,
    remainingForMin,
    subtotal,
    absoluteImageUrl,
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
  };
}

function slugifyFilePart(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'item'
  );
}

export async function fetchItemImageAsFile(
  rawImageUrl: string | null | undefined,
  itemName: string
): Promise<File | null> {
  const target = rawImageUrl?.trim();
  if (!target) return null;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(target, { mode: 'cors', signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob || blob.size === 0 || !blob.type.startsWith('image/')) {
      return null;
    }
    const ext = blob.type.includes('png')
      ? 'png'
      : blob.type.includes('webp')
        ? 'webp'
        : 'jpg';
    return new File([blob], `cafe-qasim-${slugifyFilePart(itemName)}.${ext}`, {
      type: blob.type,
    });
  } catch {
    return null;
  }
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function renderItemOrderCardPngFile(
  input: ItemWhatsAppOrderInput,
  settings?: Partial<Settings> | null
): Promise<File | null> {
  if (typeof document === 'undefined') return null;
  try {
    const width = 640;
    const height = 400;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const cafeName = (settings?.cafe_name?.trim() || 'Cafe Qasim').toUpperCase();
    const qty = Math.max(1, Math.round(Number(input.qty) || 1));
    const unitRate = Math.max(0, Math.round(Number(input.unitRate) || 0));
    const subtotal = unitRate * qty;
    const rules = getOrderRules(settings);

    // Warm cream card background
    ctx.fillStyle = '#fff8f1';
    ctx.fillRect(0, 0, width, height);

    // Top orange brand bar
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 0, width, 68);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(cafeName, 32, 44);

    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('WHATSAPP ORDER', width - 32, 42);

    // Category & Size pills
    let y = 114;
    ctx.textAlign = 'left';
    const catLabel = input.categoryLabel?.trim() || (input.type === 'deal' ? 'Khaas Deal' : 'Menu');
    const pillText = input.sizeLabel?.trim() ? `${catLabel} • ${input.sizeLabel.trim()}` : catLabel;
    ctx.font = '800 15px system-ui, -apple-system, sans-serif';
    const pillW = Math.min(width - 64, ctx.measureText(pillText).width + 28);
    ctx.fillStyle = '#ffedd5';
    ctx.beginPath();
    ctx.roundRect(32, y - 24, pillW, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#9a3412';
    ctx.fillText(pillText, 46, y - 3);
    y += 42;

    // Item Title
    ctx.fillStyle = '#1c1917';
    ctx.font = '900 32px system-ui, -apple-system, sans-serif';
    const nameLines = wrapCanvasText(ctx, input.name.trim(), width - 64).slice(0, 2);
    for (const line of nameLines) {
      ctx.fillText(line, 32, y);
      y += 40;
    }

    y += 14;
    // Price & Qty box
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#e7ded5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(32, y, width - 64, 78, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#57534e';
    ctx.font = '700 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Quantity: ${qty}`, 52, y + 32);
    ctx.fillText(`Delivery: ${rules.deliveryFeeLabel}`, 52, y + 58);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#c2410c';
    ctx.font = '900 30px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(formatRs(subtotal), width - 52, y + 48);

    // Footer
    ctx.textAlign = 'center';
    ctx.fillStyle = '#6b625b';
    ctx.font = '600 14px system-ui, -apple-system, sans-serif';
    const footerNote =
      subtotal < rules.minOrder
        ? `Minimum order ${formatRs(rules.minOrder)} hai — mazeed items add kar sakte hain`
        : 'Mazhar Farid Colony, Sadiqabad • Cash on Delivery';
    ctx.fillText(footerNote, width / 2, height - 28);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/png')
    );
    if (!blob) return null;
    return new File([blob], `cafe-qasim-${slugifyFilePart(input.name)}.png`, {
      type: 'image/png',
    });
  } catch {
    return null;
  }
}

function openExternalLinkSafe(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function canBrowserShareFiles(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };
  if (typeof nav.share !== 'function' || typeof nav.canShare !== 'function') {
    return false;
  }
  try {
    const probe = new File(['x'], 'probe.png', { type: 'image/png' });
    return nav.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export interface ItemWhatsAppOrderResult {
  method: 'share' | 'wa_me' | 'cancelled';
  waUrl: string;
  message: string;
  belowMinOrder: boolean;
  minOrder: number;
  sharedImageFile: boolean;
}

export async function shareOrOpenItemWhatsAppOrder(
  input: ItemWhatsAppOrderInput,
  settings?: Partial<Settings> | null
): Promise<ItemWhatsAppOrderResult> {
  const { waUrl, message, belowMinOrder, minOrder, absoluteImageUrl } =
    buildItemWhatsAppWaMeUrl(input, settings);
  const cafeName = settings?.cafe_name?.trim() || 'Cafe Qasim';

  // If browser cannot share image files (most desktop browsers), open wa.me immediately
  // inside the synchronous click callstack so popup blockers never block WhatsApp.
  if (!canBrowserShareFiles()) {
    openExternalLinkSafe(waUrl);
    return {
      method: 'wa_me',
      waUrl,
      message,
      belowMinOrder,
      minOrder,
      sharedImageFile: false,
    };
  }

  let file = await fetchItemImageAsFile(
    absoluteImageUrl || input.imageUrl,
    input.name
  );
  if (!file) {
    file = await renderItemOrderCardPngFile(input, settings);
  }

  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };

  if (file && typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({
        title: `${input.name} — ${cafeName}`,
        text: message,
        files: [file],
      });
      return {
        method: 'share',
        waUrl,
        message,
        belowMinOrder,
        minOrder,
        sharedImageFile: true,
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          method: 'cancelled',
          waUrl,
          message,
          belowMinOrder,
          minOrder,
          sharedImageFile: false,
        };
      }
      // Fall through to wa.me fallback
    }
  }

  openExternalLinkSafe(waUrl);
  return {
    method: 'wa_me',
    waUrl,
    message,
    belowMinOrder,
    minOrder,
    sharedImageFile: false,
  };
}
