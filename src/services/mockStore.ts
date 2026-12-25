import {
  SEED_CATEGORIES,
  SEED_DEALS,
  SEED_MENU_ITEMS,
  SEED_SETTINGS,
  createSeedClosings,
  createSeedExpenses,
  createSeedOrders,
} from '../data/seedData';
import { normalizeBannerType } from '../lib/bannerConfig';
import { normalizeMenuCategoriesAndItems } from '../lib/categoryOrganization';
import type {
  CashClosing,
  Category,
  Deal,
  Expense,
  MenuItem,
  Order,
  Settings,
} from '../types/db';

const STORAGE_KEY = 'cafe_qasim_mock_db_v1';

export interface MockDatabaseState {
  categories: Category[];
  menu_items: MenuItem[];
  deals: Deal[];
  settings: Settings;
  orders: Order[];
  expenses: Expense[];
  cash_closings: CashClosing[];
  nextOrderNo: number;
  nextId: number;
}

function getInitialState(): MockDatabaseState {
  return {
    categories: SEED_CATEGORIES,
    menu_items: SEED_MENU_ITEMS,
    deals: SEED_DEALS,
    settings: SEED_SETTINGS,
    orders: createSeedOrders(),
    expenses: createSeedExpenses(),
    cash_closings: createSeedClosings(),
    nextOrderNo: 1004,
    nextId: 500,
  };
}

const seedItemImageMap = new Map(SEED_MENU_ITEMS.map((i) => [i.id, i.image_url]));
const seedDealImageMap = new Map(SEED_DEALS.map((d) => [d.id, d.image_url]));

function migrateMockDb(state: MockDatabaseState): MockDatabaseState {
  const rawCategories = (state.categories ?? SEED_CATEGORIES).map((c) => ({
    ...c,
    banner_type: normalizeBannerType(c.banner_type),
  }));
  const rawItems = (state.menu_items ?? SEED_MENU_ITEMS).map((item) => {
    if (!item.image_url || item.image_url.startsWith('/src/assets/images/')) {
      return { ...item, image_url: seedItemImageMap.get(item.id) ?? item.image_url };
    }
    return item;
  });
  const normalized = normalizeMenuCategoriesAndItems(rawCategories, rawItems);

  return {
    ...state,
    settings: {
      ...state.settings,
      all_banner_type: normalizeBannerType(state.settings?.all_banner_type),
    },
    categories: normalized.categories,
    menu_items: normalized.items,
    deals: (state.deals ?? SEED_DEALS).map((deal) => {
      if (!deal.image_url || deal.image_url.startsWith('/src/assets/images/')) {
        return { ...deal, image_url: seedDealImageMap.get(deal.id) ?? deal.image_url };
      }
      return deal;
    }),
  };
}

export function loadMockDb(): MockDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as MockDatabaseState;
    if (!parsed || !Array.isArray(parsed.menu_items) || !parsed.settings) {
      const initial = getInitialState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return migrateMockDb(parsed);
  } catch {
    return getInitialState();
  }
}

export function saveMockDb(state: MockDatabaseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function updateMockDb(updater: (state: MockDatabaseState) => MockDatabaseState): MockDatabaseState {
  const current = loadMockDb();
  const next = updater(current);
  saveMockDb(next);
  return next;
}

export const MOCK_ORDER_EVENT = 'cafe-qasim-mock-order-updated';

export function emitMockOrderEvent(order: Order): void {
  try {
    window.dispatchEvent(new CustomEvent(MOCK_ORDER_EVENT, { detail: order }));
  } catch {
    // ignore SSR
  }
}
