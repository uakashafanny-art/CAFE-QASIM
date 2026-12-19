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
    return mergeMissingHeroOverrides(data as Settings);
  },

  async update(patch: Partial<Settings>): Promise<Settings> {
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
      if (isHeroColumnMissingError(error)) {
        // Check which columns actually exist in the live row so existing ones (e.g. hero_image_url) still persist in Supabase.
        const currentRowRes = await client.from('settings').select('*').eq('id', 1).single();
        const missingCols = currentRowRes.data
          ? HERO_OPTIONAL_COLUMNS.filter((col) => !(col in (currentRowRes.data as Record<string, unknown>)))
          : [...HERO_OPTIONAL_COLUMNS];

        const { heroPatch, corePatch, hasHeroFields } = splitHeroPatch(dbPatch, missingCols);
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
          return mergeMissingHeroOverrides(retryData as Settings);
        }
        const current = await this.get();
        return { ...current, ...heroPatch };
      }
      throw new Error(error.message);
    }

    return mergeMissingHeroOverrides(data as Settings);
  },
};
