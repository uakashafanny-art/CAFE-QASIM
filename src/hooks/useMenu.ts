import { useQuery } from '@tanstack/react-query';
import { normalizeMenuCategoriesAndItems } from '../lib/categoryOrganization';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { dealsService } from '../services/dealsService';
import { menuService, type MenuData } from '../services/menuService';
import { settingsService } from '../services/settingsService';
import type { Deal } from '../types/db';

const MENU_CACHE_KEY = 'cafe_qasim_menu_cache_v1';
const DEALS_CACHE_KEY = 'cafe_qasim_deals_cache_v1';

function readMenuCache(): MenuData | undefined {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return undefined;
    const raw = window.localStorage.getItem(MENU_CACHE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<MenuData>;
    if (
      parsed &&
      Array.isArray(parsed.categories) &&
      Array.isArray(parsed.items) &&
      parsed.categories.length > 0 &&
      parsed.items.length > 0
    ) {
      // Never serve mock/seed cache when Supabase is configured for live data
      if (isSupabaseConfigured && parsed.source === 'mock') {
        return undefined;
      }
      const normalized = normalizeMenuCategoriesAndItems(parsed.categories, parsed.items);
      return {
        categories: normalized.categories.filter((c) => c.is_active),
        items: normalized.items,
        source: parsed.source,
      };
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

function writeMenuCache(data: MenuData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    // Never poison the live menu cache with seed/mock fallback rates
    if (isSupabaseConfigured && data.source === 'mock') return;
    if (data.categories.length > 0 && data.items.length > 0) {
      window.localStorage.setItem(MENU_CACHE_KEY, JSON.stringify(data));
    }
  } catch {
    // ignore quota errors
  }
}

function readDealsCache(): Deal[] | undefined {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return undefined;
    const raw = window.localStorage.getItem(DEALS_CACHE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as Deal[];
    }
  } catch {
    // ignore storage errors
  }
  return undefined;
}

function writeDealsCache(deals: Deal[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (deals.length > 0) {
      window.localStorage.setItem(DEALS_CACHE_KEY, JSON.stringify(deals));
    }
  } catch {
    // ignore quota errors
  }
}

export function useMenu(includeInactive = false) {
  return useQuery({
    queryKey: ['menu', includeInactive],
    queryFn: async () => {
      const data = await menuService.getMenu(includeInactive);
      if (!includeInactive) {
        writeMenuCache(data);
      }
      return data;
    },
    initialData: includeInactive ? undefined : readMenuCache,
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
  });
}

export function useDeals(includeInactive = false) {
  return useQuery({
    queryKey: ['deals', includeInactive],
    queryFn: async () => {
      const deals = await dealsService.getDeals(includeInactive);
      if (!includeInactive) {
        writeDealsCache(deals);
      }
      return deals;
    },
    initialData: includeInactive ? undefined : readDealsCache,
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => settingsService.get(),
    staleTime: 5 * 60_000,
    gcTime: 15 * 60_000,
  });
}
