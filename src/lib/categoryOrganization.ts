import type { Category, MenuItem } from '../types/db';

export const PARATHA_CATEGORY_NAME = 'Paratha';
export const ROTI_NAAN_CATEGORY_NAME = 'Roti & Naan';
export const BBQ_CATEGORY_NAME = 'BBQ';

const PREFERRED_SORT_ORDER: Record<string, number> = {
  nashta: 1,
  paratha: 2,
  salan: 3,
  karahi: 4,
  'roti & naan': 5,
  bbq: 6,
  'fast food': 7,
  'chai & drinks': 8,
};

function normalizeKey(value: string | null | undefined): string {
  return (value ?? '').trim().toLowerCase();
}

function isComboItemName(name: string): boolean {
  const lower = normalizeKey(name);
  return lower.includes('+') || /\bcombo\b/.test(lower);
}

/**
 * Matches standalone paratha items (e.g. Aloo Paratha, Chicken Cheese Paratha, Sada Paratha,
 * Qeema Paratha) while keeping combos like "Doodh Patti + Paratha" in Nashta.
 */
export function isStandaloneParathaItem(name: string): boolean {
  const lower = normalizeKey(name);
  if (!lower || isComboItemName(lower)) return false;
  return /\bparath[ae]s?\b/.test(lower);
}

/**
 * Matches standalone roti / naan items (e.g. Roti, Tandoori Naan, Roghni Naan, Garlic Naan,
 * Sada Naan, Phulka, Chapati, Kulcha) using item name only — never description text.
 */
export function isRotiOrNaanItem(name: string): boolean {
  const lower = normalizeKey(name);
  if (!lower || isComboItemName(lower)) return false;
  if (/\bparath[ae]s?\b/.test(lower)) return false;
  return /\b(roti|rotian|naan|nan|phulka|chapati|kulcha|khameeri)\b/.test(lower);
}

/**
 * Matches standalone tikka items (e.g. Chicken Tikka, Chicken Tikka Leg, Malai Tikka, Tikka Boti)
 * while leaving fast-food dishes like "Chicken Tikka Pizza (M)", wraps, or burgers in Fast Food.
 */
export function isStandaloneTikkaItem(name: string): boolean {
  const lower = normalizeKey(name);
  if (!lower || isComboItemName(lower)) return false;
  if (/\b(pizza|burger|shawarma|roll|wrap|parath[ae]s?|sandwich|fries|pasta)\b/.test(lower)) {
    return false;
  }
  return /\btikka\b/.test(lower);
}

export function getTargetCategoryNameForItem(item: Pick<MenuItem, 'name' | 'category_name'>): string | null {
  if (isStandaloneParathaItem(item.name)) {
    return PARATHA_CATEGORY_NAME;
  }
  if (isRotiOrNaanItem(item.name)) {
    return ROTI_NAAN_CATEGORY_NAME;
  }
  if (isStandaloneTikkaItem(item.name)) {
    return BBQ_CATEGORY_NAME;
  }
  return null;
}

function pickCategoryId(existing: Category[], preferredId: number): number {
  const used = new Set(existing.map((c) => c.id));
  if (!used.has(preferredId)) return preferredId;
  const maxId = existing.reduce((max, c) => Math.max(max, c.id), 0);
  return maxId + 1;
}

function makeFallbackCategory(id: number, name: string, sortOrder: number): Category {
  return {
    id,
    name,
    sort_order: sortOrder,
    is_active: true,
    banner_type: 'default',
    banner_video_url: null,
    banner_poster_url: null,
    banner_image_url: null,
    banner_caption: null,
  };
}

/**
 * Ensures "Paratha" and "Roti & Naan" (and "BBQ" if any tikka items exist without a BBQ row)
 * appear in `categories`, and reassigns matching standalone items into them without altering
 * item IDs, names, rates, descriptions, deals, or status.
 *
 * Works identically for:
 * - Local mock DB migrations (`localStorage`)
 * - Live Supabase responses before the owner runs the SQL migration
 */
export function normalizeMenuCategoriesAndItems(
  rawCategories: Category[],
  rawItems: MenuItem[]
): { categories: Category[]; items: MenuItem[]; virtualCategoryIds: Set<number> } {
  const categories: Category[] = rawCategories.map((c) => ({ ...c }));
  const virtualCategoryIds = new Set<number>();

  // If categories query failed or returned empty while DB items exist, infer categories from items
  if (categories.length === 0 && rawItems.length > 0) {
    const inferred = new Map<number, string>();
    for (const item of rawItems) {
      const name = (item.category_name ?? '').trim();
      if (name && !inferred.has(item.category_id)) {
        inferred.set(item.category_id, name);
      }
    }
    let idx = 1;
    for (const [id, name] of inferred.entries()) {
      const sortOrder = PREFERRED_SORT_ORDER[normalizeKey(name)] ?? 100 + idx;
      categories.push(makeFallbackCategory(id, name, sortOrder));
      virtualCategoryIds.add(id);
      idx += 1;
    }
  }

  let parathaCat = categories.find((c) => normalizeKey(c.name) === normalizeKey(PARATHA_CATEGORY_NAME));
  let rotiNaanCat = categories.find((c) => normalizeKey(c.name) === normalizeKey(ROTI_NAAN_CATEGORY_NAME));
  let bbqCat = categories.find((c) => normalizeKey(c.name) === normalizeKey(BBQ_CATEGORY_NAME));

  const hasParathaItem = rawItems.some((it) => isStandaloneParathaItem(it.name));
  const hasRotiNaanItem = rawItems.some((it) => isRotiOrNaanItem(it.name));
  const hasTikkaItem = rawItems.some((it) => isStandaloneTikkaItem(it.name));

  // Always ensure Paratha and Roti & Naan appear on live sites even if DB only has the old 6 categories
  if (!parathaCat && (hasParathaItem || categories.length > 0)) {
    const id = pickCategoryId(categories, 7);
    parathaCat = makeFallbackCategory(id, PARATHA_CATEGORY_NAME, PREFERRED_SORT_ORDER.paratha);
    categories.push(parathaCat);
    virtualCategoryIds.add(id);
  }

  if (!rotiNaanCat && (hasRotiNaanItem || categories.length > 0)) {
    const id = pickCategoryId(categories, 8);
    rotiNaanCat = makeFallbackCategory(id, ROTI_NAAN_CATEGORY_NAME, PREFERRED_SORT_ORDER['roti & naan']);
    categories.push(rotiNaanCat);
    virtualCategoryIds.add(id);
  }

  if (!bbqCat && hasTikkaItem) {
    const id = pickCategoryId(categories, 4);
    bbqCat = makeFallbackCategory(id, BBQ_CATEGORY_NAME, PREFERRED_SORT_ORDER.bbq);
    categories.push(bbqCat);
    virtualCategoryIds.add(id);
  }

  const orderedCategories = [...categories].sort((a, b) => {
    const pa = PREFERRED_SORT_ORDER[normalizeKey(a.name)];
    const pb = PREFERRED_SORT_ORDER[normalizeKey(b.name)];
    if (pa !== undefined && pb !== undefined && pa !== pb) return pa - pb;
    if (pa !== undefined && pb === undefined) return -1;
    if (pa === undefined && pb !== undefined) return 1;
    return a.sort_order - b.sort_order || a.id - b.id;
  });

  const catById = new Map(orderedCategories.map((c) => [c.id, c]));
  const catByName = new Map(orderedCategories.map((c) => [normalizeKey(c.name), c]));

  const items: MenuItem[] = rawItems.map((item) => {
    const targetName = getTargetCategoryNameForItem(item);
    if (targetName) {
      const targetCat = catByName.get(normalizeKey(targetName));
      if (targetCat) {
        return {
          ...item,
          category_id: targetCat.id,
          category_name: targetCat.name,
        };
      }
    }
    const currentCat = catById.get(item.category_id);
    if (currentCat && item.category_name !== currentCat.name) {
      return {
        ...item,
        category_name: currentCat.name,
      };
    }
    return item;
  });

  return { categories: orderedCategories, items, virtualCategoryIds };
}
