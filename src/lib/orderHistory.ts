import { LAST_ORDER_STORAGE_KEY, type SavedOrderEntry } from './customerHelpers';
import type { Deal, MenuItem } from '../types/db';

export const ORDER_HISTORY_STORAGE_KEY = 'cafe_qasim_order_history_v1';
export const ORDER_HISTORY_MIGRATED_KEY = 'cafe_qasim_order_history_migrated_v1';
export const LEGACY_ORDER_ID = 'legacy-last-order';
export const MAX_ORDER_HISTORY_ENTRIES = 50;

export type OrderHistoryType = 'delivery' | 'takeaway' | 'table';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface OrderHistoryItem {
  type: 'item' | 'deal';
  id: number;
  name: string;
  qty: number;
  rate: number;
}

export interface OrderHistoryEntry {
  id: string;
  orderNo: number | null;
  createdAt: string;
  orderType: OrderHistoryType;
  phone: string;
  total: number;
  items: OrderHistoryItem[];
  isLegacy?: boolean;
}

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore storage errors (private mode / blocked storage)
  }
  return null;
}

function clampQty(raw: number): number {
  if (!Number.isFinite(raw)) return 1;
  return Math.min(20, Math.max(1, Math.round(raw)));
}

function sanitizeAmount(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0) return 0;
  return Math.round(raw);
}

function normalizeOrderType(raw: unknown): OrderHistoryType {
  if (raw === 'takeaway' || raw === 'table' || raw === 'delivery') return raw;
  return 'delivery';
}

function sanitizeItem(raw: unknown): OrderHistoryItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const type = obj.type === 'deal' ? 'deal' : obj.type === 'item' ? 'item' : null;
  const id = typeof obj.id === 'number' && Number.isFinite(obj.id) && obj.id > 0 ? Math.round(obj.id) : null;
  if (!type || id === null) return null;
  const name =
    typeof obj.name === 'string' && obj.name.trim().length > 0
      ? obj.name.trim()
      : `${type === 'deal' ? 'Deal' : 'Item'} #${id}`;
  const qty = clampQty(typeof obj.qty === 'number' ? obj.qty : 1);
  const rate = sanitizeAmount(typeof obj.rate === 'number' ? obj.rate : 0);
  return { type, id, name, qty, rate };
}

function sanitizeEntry(raw: unknown): OrderHistoryEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim().length > 0 ? obj.id.trim() : null;
  if (!id) return null;
  const orderNo =
    typeof obj.orderNo === 'number' && Number.isFinite(obj.orderNo) && obj.orderNo > 0
      ? Math.round(obj.orderNo)
      : null;
  const createdAt =
    typeof obj.createdAt === 'string' && !Number.isNaN(new Date(obj.createdAt).getTime())
      ? obj.createdAt
      : new Date(0).toISOString();
  const items = Array.isArray(obj.items)
    ? obj.items.map(sanitizeItem).filter((it): it is OrderHistoryItem => it !== null)
    : [];
  if (items.length === 0) return null;
  const computedTotal = items.reduce((s, it) => s + it.rate * it.qty, 0);
  const total =
    typeof obj.total === 'number' && Number.isFinite(obj.total) && obj.total >= 0
      ? Math.round(obj.total)
      : computedTotal;
  return {
    id,
    orderNo,
    createdAt,
    orderType: normalizeOrderType(obj.orderType),
    phone: typeof obj.phone === 'string' ? obj.phone.trim() : '',
    total,
    items,
    ...(obj.isLegacy ? { isLegacy: true } : {}),
  };
}

export function orderHistorySignature(items: Array<{ type: 'item' | 'deal'; id: number; qty: number }>): string {
  return [...items]
    .map((it) => `${it.type}:${Math.round(it.id)}:${clampQty(it.qty)}`)
    .sort()
    .join('|');
}

export function dedupeAndSortHistory(entries: OrderHistoryEntry[]): OrderHistoryEntry[] {
  const sorted = [...entries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const seenIds = new Set<string>();
  const seenOrderNos = new Set<number>();
  const nonLegacySignatures = new Set<string>();

  for (const e of sorted) {
    if (!e.isLegacy) {
      nonLegacySignatures.add(orderHistorySignature(e.items));
    }
  }

  const out: OrderHistoryEntry[] = [];
  for (const e of sorted) {
    if (seenIds.has(e.id)) continue;
    if (e.orderNo !== null && seenOrderNos.has(e.orderNo)) continue;
    if (e.isLegacy && nonLegacySignatures.has(orderHistorySignature(e.items))) {
      // Skip legacy duplicate when the exact same order already exists in history
      continue;
    }
    seenIds.add(e.id);
    if (e.orderNo !== null) seenOrderNos.add(e.orderNo);
    out.push(e);
    if (out.length >= MAX_ORDER_HISTORY_ENTRIES) break;
  }
  return out;
}

export function loadOrderHistory(storage: StorageLike | null = getDefaultStorage()): OrderHistoryEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(ORDER_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const cleaned = parsed
      .map(sanitizeEntry)
      .filter((entry): entry is OrderHistoryEntry => entry !== null);
    return dedupeAndSortHistory(cleaned);
  } catch {
    return [];
  }
}

function writeOrderHistory(entries: OrderHistoryEntry[], storage: StorageLike | null): void {
  if (!storage) return;
  try {
    const cleaned = dedupeAndSortHistory(entries);
    storage.setItem(ORDER_HISTORY_STORAGE_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore storage errors
  }
}

export function saveOrderToHistory(
  input: {
    id?: string;
    orderNo: number;
    createdAt?: string;
    orderType: OrderHistoryType;
    phone: string;
    total: number;
    items: OrderHistoryItem[];
  },
  storage: StorageLike | null = getDefaultStorage()
): OrderHistoryEntry[] {
  const cleanOrderNo = Math.round(input.orderNo);
  const entry: OrderHistoryEntry = {
    id: input.id?.trim() || `ord-${cleanOrderNo}`,
    orderNo: Number.isFinite(cleanOrderNo) && cleanOrderNo > 0 ? cleanOrderNo : null,
    createdAt: input.createdAt || new Date().toISOString(),
    orderType: normalizeOrderType(input.orderType),
    phone: input.phone.trim(),
    total: sanitizeAmount(input.total),
    items: input.items.map((it) => ({
      type: it.type,
      id: Math.round(it.id),
      name: it.name.trim() || `${it.type === 'deal' ? 'Deal' : 'Item'} #${it.id}`,
      qty: clampQty(it.qty),
      rate: sanitizeAmount(it.rate),
    })),
  };

  if (entry.items.length === 0) return loadOrderHistory(storage);
  const current = loadOrderHistory(storage);
  const next = dedupeAndSortHistory([entry, ...current]);
  writeOrderHistory(next, storage);
  return next;
}

function readLegacyEntriesFromStorage(storage: StorageLike | null): SavedOrderEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(LAST_ORDER_STORAGE_KEY);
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
        qty: clampQty(e.qty),
      }));
  } catch {
    return [];
  }
}

function resolveLegacyItems(
  legacy: SavedOrderEntry[],
  liveItems: MenuItem[],
  liveDeals: Deal[]
): { items: OrderHistoryItem[]; total: number; resolvedAllNames: boolean } {
  const itemMap = new Map(liveItems.map((i) => [i.id, i]));
  const dealMap = new Map(liveDeals.map((d) => [d.id, d]));

  let resolvedAllNames = true;
  const items: OrderHistoryItem[] = legacy.map((entry) => {
    if (entry.type === 'deal') {
      const deal = dealMap.get(entry.id);
      if (deal) {
        return {
          type: 'deal',
          id: entry.id,
          name: deal.name,
          qty: entry.qty,
          rate: sanitizeAmount(deal.price),
        };
      }
      resolvedAllNames = false;
      return {
        type: 'deal',
        id: entry.id,
        name: `Deal #${entry.id}`,
        qty: entry.qty,
        rate: 0,
      };
    }

    const item = itemMap.get(entry.id);
    if (item) {
      return {
        type: 'item',
        id: entry.id,
        name: item.name,
        qty: entry.qty,
        rate: sanitizeAmount(item.rate),
      };
    }
    resolvedAllNames = false;
    return {
      type: 'item',
      id: entry.id,
      name: `Item #${entry.id}`,
      qty: entry.qty,
      rate: 0,
    };
  });

  const total = items.reduce((s, it) => s + it.rate * it.qty, 0);
  return { items, total, resolvedAllNames };
}

/**
 * Idempotently migrates legacy `cafe_qasim_last_order_v1` data into
 * `cafe_qasim_order_history_v1` without creating duplicates or resurrecting
 * after a user clears history.
 */
export function migrateLegacyLastOrder(options: {
  liveItems?: MenuItem[];
  liveDeals?: Deal[];
  storage?: StorageLike | null;
} = {}): OrderHistoryEntry[] {
  const storage = options.storage === undefined ? getDefaultStorage() : options.storage;
  const liveItems = options.liveItems ?? [];
  const liveDeals = options.liveDeals ?? [];
  if (!storage) return [];

  const current = loadOrderHistory(storage);
  const legacy = readLegacyEntriesFromStorage(storage);

  // If a legacy entry already exists and live menu just loaded, enrich its names/prices once.
  const existingLegacyIdx = current.findIndex((e) => e.id === LEGACY_ORDER_ID && e.isLegacy);
  if (existingLegacyIdx !== -1 && (liveItems.length > 0 || liveDeals.length > 0)) {
    const existing = current[existingLegacyIdx];
    const hasPlaceholder = existing.items.some(
      (it) => it.rate === 0 || /^(Item|Deal) #\d+$/.test(it.name)
    );
    if (hasPlaceholder && legacy.length > 0) {
      const resolved = resolveLegacyItems(legacy, liveItems, liveDeals);
      const next = [...current];
      next[existingLegacyIdx] = {
        ...existing,
        items: resolved.items,
        total: resolved.total,
      };
      writeOrderHistory(next, storage);
      return dedupeAndSortHistory(next);
    }
  }

  let migrated = false;
  try {
    migrated = storage.getItem(ORDER_HISTORY_MIGRATED_KEY) === '1';
  } catch {
    migrated = false;
  }

  if (migrated) return current;

  try {
    storage.setItem(ORDER_HISTORY_MIGRATED_KEY, '1');
  } catch {
    // ignore
  }

  if (legacy.length === 0) return current;

  const legacySig = orderHistorySignature(legacy);
  const alreadyPresent = current.some(
    (e) => e.id === LEGACY_ORDER_ID || orderHistorySignature(e.items) === legacySig
  );
  if (alreadyPresent) return current;

  const resolved = resolveLegacyItems(legacy, liveItems, liveDeals);
  const legacyEntry: OrderHistoryEntry = {
    id: LEGACY_ORDER_ID,
    orderNo: null,
    createdAt: new Date(0).toISOString(),
    orderType: 'delivery',
    phone: '',
    total: resolved.total,
    items: resolved.items,
    isLegacy: true,
  };

  const next = dedupeAndSortHistory([...current, legacyEntry]);
  writeOrderHistory(next, storage);
  return next;
}

export function clearOrderHistory(storage: StorageLike | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(ORDER_HISTORY_STORAGE_KEY);
    // Keep migrated marker so clearing history does not resurrect legacy last_order data
    storage.setItem(ORDER_HISTORY_MIGRATED_KEY, '1');
  } catch {
    // ignore
  }
}

export function formatOrderTypeLabel(orderType: OrderHistoryType): string {
  if (orderType === 'takeaway') return 'Takeaway';
  if (orderType === 'table') return 'Table';
  return 'Delivery';
}
