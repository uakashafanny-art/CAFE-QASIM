import {
  getReadySupabase,
  getSupabaseForDirectQuery,
  isSupabaseSchemaMissingError,
  markSupabaseReady,
  markSupabaseUnavailable,
} from '../lib/supabaseClient';
import { normalizeMenuCategoriesAndItems } from '../lib/categoryOrganization';
import type { Category, MenuItem } from '../types/db';
import { loadMockDb, updateMockDb } from './mockStore';

function getMockMenu(includeInactive: boolean): MenuData {
  const db = loadMockDb();
  const normalized = normalizeMenuCategoriesAndItems(db.categories, db.menu_items);
  const categories = includeInactive
    ? normalized.categories
    : normalized.categories.filter((c) => c.is_active);
  const items = (includeInactive ? normalized.items : normalized.items.filter((i) => i.is_active))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
  return { categories, items };
}

export interface MenuData {
  categories: Category[];
  items: MenuItem[];
}

export const menuService = {
  async getMenu(includeInactive = false): Promise<MenuData> {
    const client = getSupabaseForDirectQuery();
    if (!client) {
      return getMockMenu(includeInactive);
    }

    let catQuery = client.from('categories').select('*').order('sort_order', { ascending: true });
    let itemQuery = client
      .from('menu_items')
      .select('*, categories(name)')
      .order('sort_order', { ascending: true })
      .order('id', { ascending: true });

    if (!includeInactive) {
      catQuery = catQuery.eq('is_active', true);
      itemQuery = itemQuery.eq('is_active', true);
    }

    const [{ data: categories, error: catErr }, { data: items, error: itemErr }] = await Promise.all([
      catQuery,
      itemQuery,
    ]);

    if (catErr || itemErr) {
      const err = catErr ?? itemErr;
      if (isSupabaseSchemaMissingError(err)) {
        markSupabaseUnavailable();
        return getMockMenu(includeInactive);
      }
      throw new Error(err!.message);
    }

    const mappedItems: MenuItem[] = (items ?? []).map((row: Record<string, unknown>) => ({
      id: Number(row.id),
      category_id: Number(row.category_id),
      category_name:
        row.categories && typeof row.categories === 'object'
          ? String((row.categories as { name?: string }).name ?? '')
          : undefined,
      name: String(row.name),
      description: row.description ? String(row.description) : null,
      rate: Number(row.rate),
      badge: row.badge ? String(row.badge) : null,
      image_url: row.image_url ? String(row.image_url) : null,
      is_available: Boolean(row.is_available),
      is_active: Boolean(row.is_active),
      sort_order: Number(row.sort_order ?? 0),
      created_at: row.created_at ? String(row.created_at) : undefined,
      updated_at: row.updated_at ? String(row.updated_at) : undefined,
    }));

    markSupabaseReady();

    const normalized = normalizeMenuCategoriesAndItems(
      (categories ?? []) as Category[],
      mappedItems
    );

    return {
      categories: includeInactive
        ? normalized.categories
        : normalized.categories.filter((c) => c.is_active),
      items: normalized.items,
    };
  },

  async createItem(input: Omit<MenuItem, 'id' | 'created_at' | 'updated_at'>): Promise<MenuItem> {
    const client = await getReadySupabase();
    if (!client) {
      let created!: MenuItem;
      updateMockDb((db) => {
        const id = db.nextId + 1;
        const catName = db.categories.find((c) => c.id === input.category_id)?.name;
        created = {
          ...input,
          id,
          category_name: catName,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        return {
          ...db,
          nextId: id,
          menu_items: [...db.menu_items, created],
        };
      });
      return created;
    }

    const { data, error } = await client
      .from('menu_items')
      .insert({
        category_id: input.category_id,
        name: input.name,
        description: input.description,
        rate: input.rate,
        badge: input.badge || null,
        image_url: input.image_url || null,
        is_available: input.is_available,
        is_active: input.is_active,
        sort_order: input.sort_order,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as MenuItem;
  },

  async updateItem(id: number, patch: Partial<MenuItem>): Promise<MenuItem> {
    const client = await getReadySupabase();
    if (!client) {
      let updated!: MenuItem;
      updateMockDb((db) => {
        const menu_items = db.menu_items.map((item) => {
          if (item.id !== id) return item;
          const nextCatId = patch.category_id ?? item.category_id;
          const catName = db.categories.find((c) => c.id === nextCatId)?.name;
          updated = {
            ...item,
            ...patch,
            category_name: catName ?? item.category_name,
            updated_at: new Date().toISOString(),
          };
          return updated;
        });
        return { ...db, menu_items };
      });
      return updated;
    }

    const { category_name: _ignored, id: _id, ...dbPatch } = patch;
    const { data, error } = await client
      .from('menu_items')
      .update(dbPatch)
      .eq('id', id)
      .select()
      .single();
    if (error) {
      if (
        dbPatch.category_id !== undefined &&
        /foreign key|menu_items_category_id_fkey/i.test(error.message)
      ) {
        throw new Error(
          'Ye nayi category abhi Supabase database mein add nahi hui. Rate/naam change save ho sakta hai; category DB mein add karne ke liye SQL migration chalayein.'
        );
      }
      throw new Error(error.message);
    }
    return data as MenuItem;
  },

  async deleteOrDeactivateItem(id: number): Promise<{ action: 'deleted' | 'deactivated' }> {
    const client = await getReadySupabase();
    if (!client) {
      let action: 'deleted' | 'deactivated' = 'deleted';
      updateMockDb((db) => {
        const usedInOrders = db.orders.some((o) =>
          (o.items ?? []).some((it) => it.item_type === 'item' && it.menu_item_id === id)
        );
        if (usedInOrders) {
          action = 'deactivated';
          return {
            ...db,
            menu_items: db.menu_items.map((i) => (i.id === id ? { ...i, is_active: false } : i)),
          };
        }
        return {
          ...db,
          menu_items: db.menu_items.filter((i) => i.id !== id),
        };
      });
      return { action };
    }

    const { count } = await client
      .from('order_items')
      .select('id', { count: 'exact', head: true })
      .eq('menu_item_id', id);

    if ((count ?? 0) > 0) {
      const { error } = await client.from('menu_items').update({ is_active: false }).eq('id', id);
      if (error) throw new Error(error.message);
      return { action: 'deactivated' };
    }

    const { error } = await client.from('menu_items').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return { action: 'deleted' };
  },

  async updateCategoryBanner(
    categoryId: number,
    patch: {
      banner_type?: Category['banner_type'];
      banner_video_url?: string | null;
      banner_poster_url?: string | null;
      banner_image_url?: string | null;
      banner_caption?: string | null;
    }
  ): Promise<Category> {
    const client = await getReadySupabase();
    if (!client) {
      let updated!: Category;
      updateMockDb((db) => {
        const categories = db.categories.map((cat) => {
          if (cat.id !== categoryId) return cat;
          updated = { ...cat, ...patch };
          return updated;
        });
        return { ...db, categories };
      });
      if (!updated) {
        throw new Error('Category nahi mili');
      }
      return updated;
    }

    const { data, error } = await client
      .from('categories')
      .update(patch)
      .eq('id', categoryId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data as Category;
  },
};
