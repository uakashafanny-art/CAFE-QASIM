import {
  getReadySupabase,
  getSupabaseForDirectQuery,
  isSupabaseSchemaMissingError,
  markSupabaseReady,
  markSupabaseUnavailable,
} from '../lib/supabaseClient';
import type { Deal } from '../types/db';
import { loadMockDb, updateMockDb } from './mockStore';

function getMockDeals(includeInactive: boolean): Deal[] {
  const db = loadMockDb();
  return (includeInactive ? db.deals : db.deals.filter((d) => d.is_active)).sort(
    (a, b) => a.sort_order - b.sort_order || a.id - b.id
  );
}

export const dealsService = {
  async getDeals(includeInactive = false): Promise<Deal[]> {
    const client = getSupabaseForDirectQuery();
    if (!client) {
      return getMockDeals(includeInactive);
    }

    let query = client
      .from('deals')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) {
      if (isSupabaseSchemaMissingError(error)) {
        markSupabaseUnavailable();
        return getMockDeals(includeInactive);
      }
      throw new Error(error.message);
    }
    markSupabaseReady();
    return (data ?? []) as Deal[];
  },

  async createDeal(input: Omit<Deal, 'id' | 'created_at' | 'updated_at'>): Promise<Deal> {
    const client = await getReadySupabase();
    if (!client) {
      let created!: Deal;
      updateMockDb((db) => {
        const id = db.nextId + 1;
        created = {
          ...input,
          id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        return { ...db, nextId: id, deals: [...db.deals, created] };
      });
      return created;
    }

    const { data, error } = await client
      .from('deals')
      .insert({
        name: input.name,
        description: input.description,
        price: input.price,
        badge: input.badge || 'Deal',
        image_url: input.image_url || null,
        is_available: input.is_available,
        is_active: input.is_active,
        sort_order: input.sort_order,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Deal;
  },

  async updateDeal(id: number, patch: Partial<Deal>): Promise<Deal> {
    const client = await getReadySupabase();
    if (!client) {
      let updated!: Deal;
      updateMockDb((db) => {
        const deals = db.deals.map((d) => {
          if (d.id !== id) return d;
          updated = { ...d, ...patch, updated_at: new Date().toISOString() };
          return updated;
        });
        return { ...db, deals };
      });
      return updated;
    }

    const { id: _id, ...dbPatch } = patch;
    const { data, error } = await client.from('deals').update(dbPatch).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    return data as Deal;
  },

  async deleteOrDeactivateDeal(id: number): Promise<{ action: 'deleted' | 'deactivated' }> {
    const client = await getReadySupabase();
    if (!client) {
      let action: 'deleted' | 'deactivated' = 'deleted';
      updateMockDb((db) => {
        const used = db.orders.some((o) =>
          (o.items ?? []).some((it) => it.item_type === 'deal' && it.deal_id === id)
        );
        if (used) {
          action = 'deactivated';
          return {
            ...db,
            deals: db.deals.map((d) => (d.id === id ? { ...d, is_active: false } : d)),
          };
        }
        return { ...db, deals: db.deals.filter((d) => d.id !== id) };
      });
      return { action };
    }

    const { count } = await client
      .from('order_items')
      .select('id', { count: 'exact', head: true })
      .eq('deal_id', id);

    if ((count ?? 0) > 0) {
      const { error } = await client.from('deals').update({ is_active: false }).eq('id', id);
      if (error) throw new Error(error.message);
      return { action: 'deactivated' };
    }

    const { error } = await client.from('deals').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { action: 'deleted' };
  },
};
