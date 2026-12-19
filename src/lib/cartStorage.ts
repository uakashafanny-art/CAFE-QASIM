import type { Deal, MenuItem } from '../types/db';

export interface CartItem {
  key: string; // e.g., "item:1" or "deal:101"
  type: 'item' | 'deal';
  id: number;
  name: string;
  rate: number;
  image_url: string | null;
  qty: number;
}

export const CART_STORAGE_KEY = 'cafe_qasim_cart_v1';
export const CART_SYNC_EVENT = 'cafe-qasim-cart-updated';
export const MAX_CART_ITEM_QTY = 20;

export function sanitizeCartItems(raw: unknown): {
  items: CartItem[];
  hadInvalidEntries: boolean;
} {
  let list: unknown[] | null = null;
  let hadInvalidEntries = false;

  if (Array.isArray(raw)) {
    list = raw;
    hadInvalidEntries = true; // legacy array format should normalize to { items }
  } else if (raw && typeof raw === 'object' && Array.isArray((raw as { items?: unknown }).items)) {
    list = (raw as { items: unknown[] }).items;
  } else {
    return { items: [], hadInvalidEntries: raw !== null && raw !== undefined };
  }

  const deduped = new Map<string, CartItem>();

  for (const entry of list) {
    if (!entry || typeof entry !== 'object') {
      hadInvalidEntries = true;
      continue;
    }
    const obj = entry as Record<string, unknown>;
    const type = obj.type === 'item' || obj.type === 'deal' ? obj.type : null;
    const rawId = Number(obj.id);
    const id = Number.isFinite(rawId) && rawId > 0 ? Math.round(rawId) : 0;
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    const rawRate = Number(obj.rate);
    const rate = Number.isFinite(rawRate) && rawRate >= 0 ? Math.round(rawRate) : -1;
    const rawQty = Number(obj.qty);
    const qty = Number.isFinite(rawQty) && rawQty > 0 ? Math.min(MAX_CART_ITEM_QTY, Math.round(rawQty)) : 0;

    if (!type || id <= 0 || !name || rate < 0 || qty <= 0) {
      hadInvalidEntries = true;
      continue;
    }

    const key = `${type}:${id}`;
    if (obj.key !== key || id !== obj.id || qty !== obj.qty || rate !== obj.rate) {
      hadInvalidEntries = true;
    }

    const image_url =
      typeof obj.image_url === 'string' && obj.image_url.trim().length > 0
        ? obj.image_url.trim()
        : null;

    const existing = deduped.get(key);
    if (existing) {
      hadInvalidEntries = true;
      existing.qty = Math.min(MAX_CART_ITEM_QTY, existing.qty + qty);
    } else {
      deduped.set(key, {
        key,
        type,
        id,
        name,
        rate,
        image_url,
        qty,
      });
    }
  }

  return {
    items: Array.from(deduped.values()),
    hadInvalidEntries,
  };
}

export function loadSanitizedCart(): CartItem[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const { items, hadInvalidEntries } = sanitizeCartItems(parsed);
    if (hadInvalidEntries) {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ items }));
    }
    return items;
  } catch {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      }
    } catch {
      // ignore storage cleanup errors
    }
    return [];
  }
}

export function reconcileCartWithCatalog(
  items: CartItem[],
  menuItems: MenuItem[],
  deals: Deal[]
): { items: CartItem[]; changed: boolean } {
  if (items.length === 0 || menuItems.length === 0) {
    return { items, changed: false };
  }

  const itemMap = new Map(menuItems.map((m) => [m.id, m]));
  const dealMap = new Map(deals.map((d) => [d.id, d]));

  let changed = false;
  const next: CartItem[] = [];

  for (const cartItem of items) {
    if (cartItem.type === 'item') {
      const live = itemMap.get(cartItem.id);
      if (!live || live.is_active === false) {
        changed = true;
        continue;
      }
      if (live.rate !== cartItem.rate || live.name !== cartItem.name) {
        changed = true;
        next.push({
          ...cartItem,
          name: live.name,
          rate: live.rate,
        });
      } else {
        next.push(cartItem);
      }
    } else {
      if (deals.length === 0) {
        next.push(cartItem);
        continue;
      }
      const live = dealMap.get(cartItem.id);
      if (!live || live.is_active === false) {
        changed = true;
        continue;
      }
      if (live.price !== cartItem.rate || live.name !== cartItem.name) {
        changed = true;
        next.push({
          ...cartItem,
          name: live.name,
          rate: live.price,
        });
      } else {
        next.push(cartItem);
      }
    }
  }

  return { items: changed ? next : items, changed };
}
