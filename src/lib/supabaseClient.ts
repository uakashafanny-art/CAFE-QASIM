import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const isDev = import.meta.env.DEV === true;

export const isSupabaseConfigured = Boolean(url?.trim() && key?.trim());

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url!.trim(), key!.trim(), {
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
  availabilityState = 'unknown';
  probePromise = null;
  notifyListeners(false);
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
 * Mock mode is allowed only in local development when environment variables
 * are absent. A configured or production application must never silently
 * switch to localStorage when Supabase cannot be reached.
 */
export async function getReadySupabase(): Promise<SupabaseClient | null> {
  if (!isSupabaseConfigured || !supabase) {
    if (isDev) return null;
    throw new Error('Supabase configuration missing. Order nahi gaya — dobara koshish karein ya call karein +92 300 3099954');
  }
  if (availabilityState === 'ready') return supabase;
  if (probePromise) return probePromise;

  probePromise = (async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      try {
        const result = await Promise.race([
          supabase.from('categories').select('id').limit(1),
          new Promise<never>((_, reject) => {
            timeoutId = setTimeout(() => reject(new Error('Supabase probe timeout')), 6000);
          }),
        ]);
        if (result.status === 404 || (result.error && isSupabaseSchemaMissingError(result.error))) {
          throw new Error('Supabase database schema is unavailable.');
        }
        if (result.error) throw result.error;
        availabilityState = 'ready';
        notifyListeners(true);
        return supabase;
      } catch (error) {
        lastError = error;
        if (isSupabaseSchemaMissingError(error)) break;
        if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * 2 ** attempt));
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    }
    availabilityState = 'unavailable';
    notifyListeners(false);
    const detail = lastError instanceof Error ? lastError.message : 'connection failed';
    throw new Error(`Supabase is unavailable (${detail}). Order nahi gaya — dobara koshish karein ya call karein +92 300 3099954`);
  })();

  try {
    return await probePromise;
  } catch (error) {
    probePromise = null;
    throw error;
  }
}
