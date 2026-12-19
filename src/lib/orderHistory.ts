import { LAST_ORDER_STORAGE_KEY, type SavedOrderEntry } from './customerHelpers';
import type { Deal, MenuItem, Order, OrderStatus } from '../types/db';

export const ORDER_HISTORY_STORAGE_KEY = 'cafe_qasim_order_history_v1';
export const ORDER_HISTORY_MIGRATED_KEY = 'cafe_qasim_order_history_migrated_v1';
export const ORDER_HISTORY_EVENT = 'cafe-qasim-order-history-updated';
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
  customerName?: string;
  customerAddress?: string;
  subtotal?: number;
  deliveryFee?: number;
  discount?: number;
  loyaltyPointsRedeemed?: number;
  paymentMethod?: string;
  status?: OrderStatus;
  statusUpdatedAt?: string;
  isLegacy?: boolean;
}

const VALID_STATUSES: ReadonlySet<string> = new Set([
  'new',
  'preparing',
  'ready',
  'out_for_delivery',
  'delivered',
  'completed',
  'cancelled',
]);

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

function emitOrderHistoryEvent(): void {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent(ORDER_HISTORY_EVENT));
    }
  } catch {
    // ignore SSR / non-DOM test environments
  }
}

export function subscribeOrderHistory(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleCustom = () => onChange();
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === ORDER_HISTORY_STORAGE_KEY || e.key === LAST_ORDER_STORAGE_KEY) {
      onChange();
    }
  };
  window.addEventListener(ORDER_HISTORY_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(ORDER_HISTORY_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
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

function sanitizeStatus(raw: unknown): OrderStatus | undefined {
  return typeof raw === 'string' && VALID_STATUSES.has(raw) ? (raw as OrderStatus) : undefined;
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
  const status = sanitizeStatus(obj.status);
  return {
    id,
    orderNo,
    createdAt,
    orderType: normalizeOrderType(obj.orderType),
    phone: typeof obj.phone === 'string' ? obj.phone.trim() : '',
    total,
    items,
    ...(typeof obj.customerName === 'string' && obj.customerName.trim()
      ? { customerName: obj.customerName.trim() }
      : {}),
    ...(typeof obj.customerAddress === 'string' && obj.customerAddress.trim()
      ? { customerAddress: obj.customerAddress.trim() }
      : {}),
    ...(typeof obj.subtotal === 'number' && Number.isFinite(obj.subtotal)
      ? { subtotal: sanitizeAmount(obj.subtotal) }
      : {}),
    ...(typeof obj.deliveryFee === 'number' && Number.isFinite(obj.deliveryFee)
      ? { deliveryFee: sanitizeAmount(obj.deliveryFee) }
      : {}),
    ...(typeof obj.discount === 'number' && Number.isFinite(obj.discount)
      ? { discount: sanitizeAmount(obj.discount) }
      : {}),
    ...(typeof obj.loyaltyPointsRedeemed === 'number' && Number.isFinite(obj.loyaltyPointsRedeemed) && obj.loyaltyPointsRedeemed > 0
      ? { loyaltyPointsRedeemed: Math.round(obj.loyaltyPointsRedeemed) }
      : {}),
    ...(typeof obj.paymentMethod === 'string' && obj.paymentMethod.trim()
      ? { paymentMethod: obj.paymentMethod.trim() }
      : {}),
    ...(status ? { status } : {}),
    ...(typeof obj.statusUpdatedAt === 'string' ? { statusUpdatedAt: obj.statusUpdatedAt } : {}),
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

function writeOrderHistory(entries: OrderHistoryEntry[], storage: StorageLike | null, emit = true): void {
  if (!storage) return;
  try {
    const cleaned = dedupeAndSortHistory(entries);
    storage.setItem(ORDER_HISTORY_STORAGE_KEY, JSON.stringify(cleaned));
    if (emit) emitOrderHistoryEvent();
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
    customerName?: string;
    customerAddress?: string;
    subtotal?: number;
    deliveryFee?: number;
    discount?: number;
    loyaltyPointsRedeemed?: number;
    paymentMethod?: string;
    status?: OrderStatus;
  },
  storage: StorageLike | null = getDefaultStorage()
): OrderHistoryEntry[] {
  const cleanOrderNo = Math.round(input.orderNo);
  const items = input.items.map((it) => ({
    type: it.type,
    id: Math.round(it.id),
    name: it.name.trim() || `${it.type === 'deal' ? 'Deal' : 'Item'} #${it.id}`,
    qty: clampQty(it.qty),
    rate: sanitizeAmount(it.rate),
  }));
  const computedSubtotal = items.reduce((s, it) => s + it.rate * it.qty, 0);
  const entry: OrderHistoryEntry = {
    id: input.id?.trim() || `ord-${cleanOrderNo}`,
    orderNo: Number.isFinite(cleanOrderNo) && cleanOrderNo > 0 ? cleanOrderNo : null,
    createdAt: input.createdAt || new Date().toISOString(),
    orderType: normalizeOrderType(input.orderType),
    phone: input.phone.trim(),
    total: sanitizeAmount(input.total),
    items,
    subtotal: input.subtotal !== undefined ? sanitizeAmount(input.subtotal) : computedSubtotal,
    ...(input.deliveryFee !== undefined ? { deliveryFee: sanitizeAmount(input.deliveryFee) } : {}),
    ...(input.discount !== undefined ? { discount: sanitizeAmount(input.discount) } : {}),
    ...(input.loyaltyPointsRedeemed && input.loyaltyPointsRedeemed > 0
      ? { loyaltyPointsRedeemed: Math.round(input.loyaltyPointsRedeemed) }
      : {}),
    ...(input.customerName?.trim() ? { customerName: input.customerName.trim() } : {}),
    ...(input.customerAddress?.trim() ? { customerAddress: input.customerAddress.trim() } : {}),
    paymentMethod: input.paymentMethod?.trim() || 'cash',
    status: input.status ?? 'new',
  };

  if (entry.items.length === 0) return loadOrderHistory(storage);
  const current = loadOrderHistory(storage);
  const next = dedupeAndSortHistory([entry, ...current]);
  writeOrderHistory(next, storage, true);
  return next;
}

/**
 * Updates the saved status of a history entry matching `orderNo`.
 * Returns `{ entries, changed, previousStatus }`.
 */
export function updateOrderHistoryStatus(
  orderNo: number,
  nextStatus: OrderStatus,
  options: {
    storage?: StorageLike | null;
    deliveryFee?: number;
    discount?: number;
    total?: number;
    emit?: boolean;
  } = {}
): { entries: OrderHistoryEntry[]; changed: boolean; previousStatus: OrderStatus | null } {
  const storage = options.storage === undefined ? getDefaultStorage() : options.storage;
  const shouldEmit = options.emit ?? true;
  if (!storage || !Number.isFinite(orderNo) || orderNo <= 0) {
    return { entries: loadOrderHistory(storage), changed: false, previousStatus: null };
  }

  const current = loadOrderHistory(storage);
  let changed = false;
  let previousStatus: OrderStatus | null = null;

  const updated = current.map((entry) => {
    if (entry.orderNo !== Math.round(orderNo)) return entry;
    previousStatus = entry.status ?? 'new';
    const statusDiff = entry.status !== nextStatus;
    const feeDiff = options.deliveryFee !== undefined && options.deliveryFee !== entry.deliveryFee;
    const discDiff = options.discount !== undefined && options.discount !== entry.discount;
    const totalDiff = options.total !== undefined && options.total !== entry.total;
    if (!statusDiff && !feeDiff && !discDiff && !totalDiff) return entry;
    changed = true;
    return {
      ...entry,
      status: nextStatus,
      ...(statusDiff ? { statusUpdatedAt: new Date().toISOString() } : {}),
      ...(options.deliveryFee !== undefined ? { deliveryFee: sanitizeAmount(options.deliveryFee) } : {}),
      ...(options.discount !== undefined ? { discount: sanitizeAmount(options.discount) } : {}),
      ...(options.total !== undefined ? { total: sanitizeAmount(options.total) } : {}),
    };
  });

  if (changed) {
    writeOrderHistory(updated, storage, shouldEmit);
  }

  return { entries: updated, changed, previousStatus };
}

/**
 * Converts a customer OrderHistoryEntry into an Order object compatible with
 * the shared thermal ReceiptPrintView & ReceiptModal components.
 */
export function orderHistoryEntryToOrder(entry: OrderHistoryEntry): Order {
  const subtotal =
    entry.subtotal !== undefined
      ? sanitizeAmount(entry.subtotal)
      : entry.items.reduce((s, it) => s + it.rate * it.qty, 0);
  const deliveryFee = entry.deliveryFee ?? 0;
  const discount = entry.discount ?? 0;
  const total = entry.total > 0 ? entry.total : Math.max(0, subtotal - discount + deliveryFee);

  const noteParts: string[] = [];
  if (entry.orderType === 'takeaway') noteParts.push('[TAKEAWAY]');
  if (entry.orderType === 'table') noteParts.push('[DINE-IN TABLE]');
  if (entry.loyaltyPointsRedeemed && entry.loyaltyPointsRedeemed > 0 && discount > 0) {
    noteParts.push(`[LOYALTY: -${entry.loyaltyPointsRedeemed} pts = -Rs ${discount}]`);
  }

  return {
    id: entry.id,
    order_no: entry.orderNo ?? 0,
    source: 'online',
    status: entry.status ?? 'new',
    payment_method: 'cash',
    payment_status:
      entry.status === 'delivered' || entry.status === 'completed'
        ? 'paid'
        : entry.status === 'cancelled'
          ? 'cancelled'
          : 'pending',
    customer_name: entry.customerName ?? null,
    customer_phone: entry.phone || null,
    customer_address:
      entry.customerAddress ??
      (entry.orderType === 'takeaway' ? 'Takeaway — Cafe Counter Pickup' : null),
    note: noteParts.length > 0 ? noteParts.join(' ') : null,
    subtotal,
    discount,
    delivery_fee: deliveryFee,
    total,
    amount_received: null,
    change_given: null,
    cancel_reason: null,
    cancelled_by: null,
    cancelled_at: null,
    created_by: null,
    updated_by: null,
    business_date: entry.createdAt.slice(0, 10),
    created_at: entry.createdAt,
    updated_at: entry.statusUpdatedAt ?? entry.createdAt,
    items: entry.items.map((it, idx) => ({
      id: idx + 1,
      order_id: entry.id,
      item_type: it.type,
      menu_item_id: it.type === 'item' ? it.id : null,
      deal_id: it.type === 'deal' ? it.id : null,
      name_snapshot: it.name,
      rate_snapshot: it.rate,
      quantity: it.qty,
      line_total: it.rate * it.qty,
    })),
  };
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
        subtotal: resolved.total,
        total: resolved.total,
      };
      writeOrderHistory(next, storage, false);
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
    subtotal: resolved.total,
    total: resolved.total,
    items: resolved.items,
    isLegacy: true,
  };

  const next = dedupeAndSortHistory([...current, legacyEntry]);
  writeOrderHistory(next, storage, false);
  return next;
}

export function clearOrderHistory(storage: StorageLike | null = getDefaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(ORDER_HISTORY_STORAGE_KEY);
    storage.setItem(ORDER_HISTORY_MIGRATED_KEY, '1');
    emitOrderHistoryEvent();
  } catch {
    // ignore
  }
}

export function formatOrderTypeLabel(orderType: OrderHistoryType): string {
  if (orderType === 'takeaway') return 'Takeaway';
  if (orderType === 'table') return 'Table';
  return 'Delivery';
}
