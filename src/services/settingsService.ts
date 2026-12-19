import { HERO_OPTIONAL_COLUMNS, isHeroColumnMissingError } from '../lib/heroConfig';
import {
  getReadySupabase,
  getSupabaseForDirectQuery,
  isSupabaseSchemaMissingError,
  markSupabaseReady,
  markSupabaseUnavailable,
} from '../lib/supabaseClient';
import type { Settings } from '../types/db';
import { loadMockDb, updateMockDb } from './mockStore';

const HERO_OVERRIDE_KEY = 'cafe_qasim_hero_overrides_v1';
const WAITER_WA_OVERRIDE_KEY = 'cafe_qasim_waiter_whatsapp_v1';

function readWaiterPhoneOverride(): string {
  try {
    return window.localStorage.getItem(WAITER_WA_OVERRIDE_KEY) ?? '';
  } catch {
    return '';
  }
}

function writeWaiterPhoneOverride(phone: string): void {
  try {
    window.localStorage.setItem(WAITER_WA_OVERRIDE_KEY, phone);
  } catch {
    // ignore storage errors
  }
}

function mergeOptionalSettingsOverrides(row: Settings): Settings {
  const merged = mergeMissingHeroOverrides(row);
  if (!('waiter_whatsapp_phone' in row)) {
    const saved = readWaiterPhoneOverride();
    return { ...merged, waiter_whatsapp_phone: saved || null };
  }
  return merged;
}

type HeroFieldKey = (typeof HERO_OPTIONAL_COLUMNS)[number];
type HeroFields = Pick<Settings, HeroFieldKey>;

function readLocalHeroOverrides(): Partial<HeroFields> {
  try {
    const raw = window.localStorage.getItem(HERO_OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<HeroFields>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeLocalHeroOverrides(patch: Partial<HeroFields>): void {
  try {
    const current = readLocalHeroOverrides();
    window.localStorage.setItem(HERO_OVERRIDE_KEY, JSON.stringify({ ...current, ...patch }));
  } catch {
    // Ignore storage quota errors
  }
}

function mergeMissingHeroOverrides(row: Settings): Settings {
  const missingCols = HERO_OPTIONAL_COLUMNS.filter((col) => !(col in row));
  if (missingCols.length === 0) return row;

  const overrides = readLocalHeroOverrides();
  const merged = { ...row };
  for (const col of missingCols) {
    if (col in overrides) {
      (merged as Record<string, unknown>)[col] = overrides[col];
    }
  }
  return merged;
}

function splitHeroPatch(
  patch: Partial<Settings>,
  keysToStrip: readonly HeroFieldKey[]
): {
  heroPatch: Partial<HeroFields>;
  corePatch: Partial<Settings>;
  hasHeroFields: boolean;
} {
  const stripSet = new Set<string>(keysToStrip);
  const heroPatch: Partial<HeroFields> = {};
  const corePatch: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(patch)) {
    if (stripSet.has(key)) {
      (heroPatch as Record<string, unknown>)[key] = value;
    } else {
      corePatch[key] = value;
    }
  }

  return {
    heroPatch,
    corePatch: corePatch as Partial<Settings>,
    hasHeroFields: Object.keys(heroPatch).length > 0,
  };
}

export const settingsService = {
  async get(): Promise<Settings> {
    const client = getSupabaseForDirectQuery();
    if (!client) {
      return loadMockDb().settings;
    }

    const { data, error } = await client.from('settings').select('*').eq('id', 1).single();
    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        markSupabaseUnavailable();
        return loadMockDb().settings;
      }
      throw new Error(error.message);
    }

    markSupabaseReady();
    return mergeOptionalSettingsOverrides(data as Settings);
  },

  async update(patch: Partial<Settings>): Promise<Settings> {
    if ('waiter_whatsapp_phone' in patch) {
      writeWaiterPhoneOverride((patch.waiter_whatsapp_phone ?? '').trim());
    }

    const client = await getReadySupabase();
    if (!client) {
      let updated!: Settings;
      updateMockDb((db) => {
        updated = {
          ...db.settings,
          ...patch,
          id: 1,
          updated_at: new Date().toISOString(),
        };
        return { ...db, settings: updated };
      });
      return updated;
    }

    const { id: _id, printer_name: _pn, ...dbPatch } = patch;
    const { data, error } = await client
      .from('settings')
      .update(dbPatch)
      .eq('id', 1)
      .select()
      .single();

    if (error) {
      const msg = (error.message || '').toLowerCase();
      const missingWaiterCol =
        'waiter_whatsapp_phone' in dbPatch &&
        (msg.includes('waiter_whatsapp_phone') || error.code === 'PGRST204' || error.code === '42703');

      if (isHeroColumnMissingError(error) || missingWaiterCol) {
        const { waiter_whatsapp_phone: waiterPhone, ...withoutWaiter } = dbPatch;
        const currentRowRes = await client.from('settings').select('*').eq('id', 1).single();
        const hasWaiterInDb = currentRowRes.data
          ? 'waiter_whatsapp_phone' in (currentRowRes.data as Record<string, unknown>)
          : false;
        const missingCols = currentRowRes.data
          ? HERO_OPTIONAL_COLUMNS.filter((col) => !(col in (currentRowRes.data as Record<string, unknown>)))
          : [...HERO_OPTIONAL_COLUMNS];

        const basePatch: Partial<Settings> = hasWaiterInDb
          ? { ...withoutWaiter, waiter_whatsapp_phone: waiterPhone }
          : withoutWaiter;

        const { heroPatch, corePatch, hasHeroFields } = splitHeroPatch(basePatch, missingCols);
        if (hasHeroFields) {
          writeLocalHeroOverrides(heroPatch);
        }
        if (Object.keys(corePatch).length > 0) {
          const { data: retryData, error: retryErr } = await client
            .from('settings')
            .update(corePatch)
            .eq('id', 1)
            .select()
            .single();
          if (retryErr) throw new Error(retryErr.message);
          return mergeOptionalSettingsOverrides(retryData as Settings);
        }
        const current = await this.get();
        return {
          ...current,
          ...heroPatch,
          ...('waiter_whatsapp_phone' in patch ? { waiter_whatsapp_phone: waiterPhone ?? null } : {}),
        };
      }
      throw new Error(error.message);
    }

    return mergeOptionalSettingsOverrides(data as Settings);
  },
};
