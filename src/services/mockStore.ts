import {
  SEED_CATEGORIES,
  SEED_DEALS,
  SEED_MENU_ITEMS,
  SEED_SETTINGS,
  SEED_STAFF,
  createSeedClosings,
  createSeedExpenses,
  createSeedOrders,
} from '../data/seedData';
import type {
  CashClosing,
  Category,
  Deal,
  Expense,
  MenuItem,
  Order,
  Profile,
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
  staff: Profile[];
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
    staff: SEED_STAFF,
    nextOrderNo: 1004,
    nextId: 500,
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
    return parsed;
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
