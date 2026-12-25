import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const hasImportMetaEnv = typeof import.meta !== 'undefined' && Boolean(import.meta.env);
const url = hasImportMetaEnv ? (import.meta.env.VITE_SUPABASE_URL as string | undefined) : undefined;
const key = hasImportMetaEnv ? (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) : undefined;

export const isSupabaseConfigured = Boolean(url && key && url.trim() !== '' && key.trim() !== '');

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!, key!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;

let availabilityState: 'unknown' | 'ready' | 'unavailable' = supabase ? 'unknown' : 'unavailable';
let probePromise: Promise<SupabaseClient | null> | null = null;
const listeners = new Set<(ready: boolean) => void>();

function notifyListeners(ready: boolean) {
  for (const fn of listeners) {
    try {
      fn(ready);
    } catch {
      // ignore subscriber errors
    }
  }
}

export function isSupabaseSchemaMissingError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    const msg = typeof err === 'string' ? err : '';
    return /PGRST205|PGRST202|42P01|schema cache|Could not find the table|does not exist/i.test(msg);
  }
  const e = err as { code?: string; message?: string; details?: string; status?: number };
  if (e.code === 'PGRST205' || e.code === 'PGRST202' || e.code === '42P01') return true;
  if (e.status === 404) return true;
  const text = `${e.message ?? ''} ${e.details ?? ''}`;
  return /PGRST205|PGRST202|42P01|schema cache|Could not find the table|Could not find the function|does not exist/i.test(
    text
  );
}

export function markSupabaseUnavailable(): void {
  if (availabilityState !== 'unavailable') {
    availabilityState = 'unavailable';
    notifyListeners(false);
  }
}

export function markSupabaseReady(): void {
  if (availabilityState !== 'ready' && supabase) {
    availabilityState = 'ready';
    notifyListeners(true);
  }
}

export function getSupabaseForDirectQuery(): SupabaseClient | null {
  if (!supabase || availabilityState === 'unavailable') return null;
  return supabase;
}

export function isSupabaseCurrentlyReady(): boolean {
  return availabilityState === 'ready';
}

export function subscribeSupabaseReady(cb: (ready: boolean) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/**
 * Returns the Supabase client only if env vars are present AND the core schema
 * (`public.categories`) is actually reachable. Otherwise returns `null` so all
 * services seamlessly fall back to `mockStore` seed data.
 */
export async function getReadySupabase(): Promise<SupabaseClient | null> {
  if (!supabase || availabilityState === 'unavailable') return null;
  if (availabilityState === 'ready') return supabase;

  if (!probePromise) {
    probePromise = (async () => {
      try {
        const probeQuery = supabase.from('categories').select('id').limit(1);
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Supabase probe timeout')), 6000)
        );
        const { error, status } = await Promise.race([probeQuery, timeoutPromise]);
        if (status === 404 || (error && isSupabaseSchemaMissingError(error))) {
          availabilityState = 'unavailable';
          notifyListeners(false);
          return null;
        }
        availabilityState = 'ready';
        notifyListeners(true);
        return supabase;
      } catch {
        availabilityState = 'unavailable';
        notifyListeners(false);
        return null;
      }
    })();
  }

  return probePromise;
}
