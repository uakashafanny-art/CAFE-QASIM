import type { Deal, MenuItem } from '../types/db';

export const DEFAULT_WA_PHONE = '923003099954';
export const LAST_ORDER_STORAGE_KEY = 'cafe_qasim_last_order_v1';

export interface SavedOrderEntry {
  type: 'item' | 'deal';
  id: number;
  qty: number;
}

export interface WhatsAppOrderItem {
  name: string;
  qty: number;
  rate: number;
}

/**
 * Normalize Pakistani phone number to digits-only international format (e.g. "923003099954").
 * Falls back to DEFAULT_WA_PHONE when empty or invalid.
 */
export function normalizeWaPhone(raw?: string | null): string {
  if (!raw) return DEFAULT_WA_PHONE;
  let digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return DEFAULT_WA_PHONE;
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0') && digits.length >= 10) {
    digits = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = `92${digits}`;
  }
  return digits.length >= 10 ? digits : DEFAULT_WA_PHONE;
}

function formatPlainRs(amount: number): string {
  const n = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rs ${n.toLocaleString('en-PK')}`;
}

export function buildWhatsAppOrderUrl(params: {
  phone?: string | null;
  cafeName?: string;
  items: WhatsAppOrderItem[];
  subtotal: number;
  deliveryFee?: number;
  deliveryFeeLabel?: string;
  discount?: number;
  total: number;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  orderType?: string;
  paymentMethod?: string;
  note?: string;
}): string {
  const waPhone = normalizeWaPhone(params.phone);
  const cafe = params.cafeName?.trim() || 'Cafe Qasim';

  const lines: string[] = [
    `Assalamualaikum ${cafe}!`,
    `Mujhe ye order dena hai:`,
    '',
  ];

  for (const it of params.items) {
    const qty = Math.max(1, Math.round(it.qty));
    lines.push(`• ${it.name} × ${qty} = ${formatPlainRs(it.rate * qty)}`);
  }

  lines.push('');
  lines.push(`Subtotal: ${formatPlainRs(params.subtotal)}`);
  if ((params.discount ?? 0) > 0) {
    lines.push(`Discount: -${formatPlainRs(params.discount ?? 0)}`);
  }
  if (params.deliveryFeeLabel?.trim()) {
    lines.push(`Delivery Fee: ${params.deliveryFeeLabel.trim()}`);
  } else if ((params.deliveryFee ?? 0) > 0) {
    lines.push(`Delivery Fee: ${formatPlainRs(params.deliveryFee ?? 0)}`);
  }
  lines.push(`Total: ${formatPlainRs(params.total)}`);

  const details: string[] = [];
  if (params.orderType?.trim()) details.push(`Order Type: ${params.orderType.trim()}`);
  if (params.paymentMethod?.trim()) details.push(`Payment: ${params.paymentMethod.trim()}`);
  if (params.customerName?.trim()) details.push(`Naam: ${params.customerName.trim()}`);
  if (params.customerPhone?.trim()) details.push(`Mobile: ${params.customerPhone.trim()}`);
  if (params.customerAddress?.trim()) details.push(`Pata / Table: ${params.customerAddress.trim()}`);
  if (params.note?.trim()) details.push(`Hidayat: ${params.note.trim()}`);

  if (details.length > 0) {
    lines.push('');
    lines.push(...details);
  }

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function saveLastOrder(entries: SavedOrderEntry[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const cleaned = entries
      .filter((e) => (e.type === 'item' || e.type === 'deal') && Number.isFinite(e.id) && e.id > 0 && e.qty > 0)
      .map((e) => ({
        type: e.type,
        id: Math.round(e.id),
        qty: Math.min(20, Math.max(1, Math.round(e.qty))),
      }));
    if (cleaned.length === 0) return;
    window.localStorage.setItem(LAST_ORDER_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore storage errors (private mode / quota)
  }
}

export function loadLastOrder(): SavedOrderEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e): e is SavedOrderEntry =>
          Boolean(e) &&
          typeof e === 'object' &&
          (e.type === 'item' || e.type === 'deal') &&
          typeof e.id === 'number' &&
          Number.isFinite(e.id) &&
          e.id > 0 &&
          typeof e.qty === 'number' &&
          Number.isFinite(e.qty) &&
          e.qty > 0
      )
      .map((e) => ({
        type: e.type,
        id: Math.round(e.id),
        qty: Math.min(20, Math.max(1, Math.round(e.qty))),
      }));
  } catch {
    return [];
  }
}

export interface ReorderResolvedProduct {
  type: 'item' | 'deal';
  id: number;
  name: string;
  rate: number;
  image_url: string | null;
  qty: number;
}

export function resolveReorderItems(
  saved: SavedOrderEntry[],
  liveItems: MenuItem[],
  liveDeals: Deal[],
  resolveItemImg: (item: MenuItem) => string | null,
  resolveDealImg: (deal: Deal) => string | null
): { toAdd: ReorderResolvedProduct[]; skippedCount: number } {
  const itemMap = new Map(liveItems.map((i) => [i.id, i]));
  const dealMap = new Map(liveDeals.map((d) => [d.id, d]));

  const toAdd: ReorderResolvedProduct[] = [];
  let skippedCount = 0;

  for (const entry of saved) {
    if (entry.type === 'item') {
      const found = itemMap.get(entry.id);
      if (!found || !found.is_available || found.is_active === false) {
        skippedCount += 1;
        continue;
      }
      toAdd.push({
        type: 'item',
        id: found.id,
        name: found.name,
        rate: found.rate,
        image_url: resolveItemImg(found),
        qty: entry.qty,
      });
    } else {
      const found = dealMap.get(entry.id);
      if (!found || !found.is_available || found.is_active === false) {
        skippedCount += 1;
        continue;
      }
      toAdd.push({
        type: 'deal',
        id: found.id,
        name: found.name,
        rate: found.price,
        image_url: resolveDealImg(found),
        qty: entry.qty,
      });
    }
  }

  return { toAdd, skippedCount };
}

export interface MenuCardGroup {
  key: string;
  baseName: string;
  categoryKey: string;
  variants: Array<{
    size: 'Half' | 'Full' | 'Standard';
    label: string;
    item: MenuItem;
  }>;
}

/**
 * Matches trailing Half / Full / Half Plate / Full Plate variants (with or without parentheses).
 * Intentionally ignores things like "Fry Egg (Half Fry)".
 */
const SIZE_SUFFIX_RE =
  /(?:\(\s*(Half|Full)(?:\s+Plate)?\s*\)|\s+(Half|Full)(?:\s+Plate)?)\s*$/i;

export function parseSizeVariant(name: string): { baseName: string; size: 'Half' | 'Full' } | null {
  const trimmed = name.trim();
  const match = trimmed.match(SIZE_SUFFIX_RE);
  if (!match) return null;
  const rawSize = (match[1] || match[2] || '').toLowerCase();
  if (rawSize !== 'half' && rawSize !== 'full') return null;
  const baseName = trimmed.slice(0, match.index).replace(/[-–—,\s]+$/, '').trim();
  if (!baseName) return null;
  return {
    baseName,
    size: rawSize === 'half' ? 'Half' : 'Full',
  };
}

/**
 * Groups paired Half/Full items within the same category into a single card entry
 * while preserving the original menu order. Solitary Half or Full items stay ungrouped.
 */
export function groupMenuItemsByVariant(items: MenuItem[]): MenuCardGroup[] {
  const candidates = new Map<
    string,
    { half?: MenuItem; full?: MenuItem; baseName: string; categoryKey: string }
  >();

  for (const item of items) {
    const parsed = parseSizeVariant(item.name);
    if (!parsed) continue;
    const categoryKey = (item.category_name || String(item.category_id)).trim().toLowerCase();
    const mapKey = `${categoryKey}::${parsed.baseName.toLowerCase()}`;
    const bucket = candidates.get(mapKey) ?? {
      baseName: parsed.baseName,
      categoryKey,
    };
    if (parsed.size === 'Half' && !bucket.half) bucket.half = item;
    if (parsed.size === 'Full' && !bucket.full) bucket.full = item;
    candidates.set(mapKey, bucket);
  }

  const emittedPairs = new Set<string>();
  const result: MenuCardGroup[] = [];

  for (const item of items) {
    const parsed = parseSizeVariant(item.name);
    if (parsed) {
      const categoryKey = (item.category_name || String(item.category_id)).trim().toLowerCase();
      const mapKey = `${categoryKey}::${parsed.baseName.toLowerCase()}`;
      const bucket = candidates.get(mapKey);
      if (bucket?.half && bucket?.full) {
        if (emittedPairs.has(mapKey)) continue;
        emittedPairs.add(mapKey);
        result.push({
          key: `pair:${mapKey}`,
          baseName: bucket.baseName,
          categoryKey,
          variants: [
            { size: 'Half', label: 'Half', item: bucket.half },
            { size: 'Full', label: 'Full', item: bucket.full },
          ],
        });
        continue;
      }
    }

    result.push({
      key: `item:${item.id}`,
      baseName: item.name,
      categoryKey: (item.category_name || String(item.category_id)).trim().toLowerCase(),
      variants: [{ size: 'Standard', label: item.name, item }],
    });
  }

  return result;
}

export interface ProductSizeVariantOption {
  size: 'Half' | 'Full';
  label: string;
  item: MenuItem;
}

export function getVariantsForItem(item: MenuItem, allItems: MenuItem[]): ProductSizeVariantOption[] {
  const parsed = parseSizeVariant(item.name);
  if (!parsed || allItems.length === 0) return [];
  const categoryKey = (item.category_name || String(item.category_id)).trim().toLowerCase();
  const baseKey = parsed.baseName.toLowerCase();

  let half: MenuItem | undefined;
  let full: MenuItem | undefined;

  for (const candidate of allItems) {
    if (candidate.is_active === false) continue;
    const candParsed = parseSizeVariant(candidate.name);
    if (!candParsed) continue;
    const candCatKey = (candidate.category_name || String(candidate.category_id)).trim().toLowerCase();
    if (candCatKey !== categoryKey || candParsed.baseName.toLowerCase() !== baseKey) continue;
    if (candParsed.size === 'Half' && !half) half = candidate;
    if (candParsed.size === 'Full' && !full) full = candidate;
  }

  if (!half || !full) return [];
  return [
    { size: 'Half', label: 'Half', item: half },
    { size: 'Full', label: 'Full', item: full },
  ];
}

export function getBestsellerItems(items: MenuItem[]): MenuItem[] {
  return items.filter(
    (it) => it.is_active !== false && (it.badge ?? '').trim().toLowerCase() === 'bestseller'
  );
}

export function getChaiUpsellItems(
  allItems: MenuItem[],
  cartItemIds: Set<number>,
  limit = 3
): MenuItem[] {
  return allItems
    .filter((it) => {
      if (!it.is_available || it.is_active === false) return false;
      const cat = (it.category_name ?? '').trim().toLowerCase();
      if (cat !== 'chai & drinks' && !cat.includes('chai')) return false;
      return !cartItemIds.has(it.id);
    })
    .slice(0, limit);
}
