import { getReadySupabase } from '../lib/supabaseClient';
import type { Profile, StaffRole } from '../types/db';
import { loadMockDb, updateMockDb } from './mockStore';

export const staffService = {
  async list(): Promise<Profile[]> {
    const client = await getReadySupabase();
    if (!client) {
      return loadMockDb().staff;
    }

    const { data, error } = await client
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Profile[];
  },

  async update(id: string, patch: { is_active?: boolean; role?: StaffRole; full_name?: string }): Promise<Profile> {
    const client = await getReadySupabase();
    if (!client) {
      let updated!: Profile;
      updateMockDb((db) => {
        const staff = db.staff.map((p) => {
          if (p.id !== id) return p;
          updated = { ...p, ...patch };
          return updated;
        });
        return { ...db, staff };
      });
      return updated;
    }

    const { data, error } = await client
      .from('profiles')
      .update(patch)
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Profile;
  },
};
