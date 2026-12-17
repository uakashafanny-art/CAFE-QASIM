import { supabase } from '../lib/supabaseClient';
import type { Settings } from '../types/db';
import { loadMockDb, updateMockDb } from './mockStore';

export const settingsService = {
  async get(): Promise<Settings> {
    if (!supabase) {
      return loadMockDb().settings;
    }

    const { data, error } = await supabase.from('settings').select('*').eq('id', 1).single();
    if (error) throw new Error(error.message);
    return data as Settings;
  },

  async update(patch: Partial<Settings>): Promise<Settings> {
    if (!supabase) {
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
    const { data, error } = await supabase
      .from('settings')
      .update(dbPatch)
      .eq('id', 1)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as Settings;
  },
};
