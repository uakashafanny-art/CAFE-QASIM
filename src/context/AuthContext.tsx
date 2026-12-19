import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  getReadySupabase,
  isSupabaseCurrentlyReady,
  subscribeSupabaseReady,
} from '../lib/supabaseClient';
import type { Profile } from '../types/db';

const AUTH_TIMEOUT_MS = 8000;
const PROFILE_CACHE_KEY = 'cq_owner_profile_cache_v1';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn' | 'blocked';

interface SessionIdentity {
  uid: string;
  email?: string;
}

interface AuthContextValue {
  status: AuthStatus;
  user: Profile | null;
  loading: boolean;
  blockedReason: string | null;
  authError: string | null;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  retry: () => void;
}

function readCachedProfile(): Profile | null {
  try {
    const raw = window.sessionStorage.getItem(PROFILE_CACHE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Profile;
    if (p && p.id && p.role === 'owner' && p.is_active) return p;
    return null;
  } catch {
    return null;
  }
}

function writeCachedProfile(profile: Profile | null): void {
  try {
    if (!profile) {
      window.sessionStorage.removeItem(PROFILE_CACHE_KEY);
    } else {
      window.sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(profile));
    }
  } catch {
    // ignore storage errors
  }
}

const AuthContext = createContext<AuthContextValue | null>(null);

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(timeoutMessage)), ms);
    promise.then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function formatProfileFetchError(message: string): string {
  if (/infinite recursion/i.test(message)) {
    return 'Database policy error (profiles RLS recursion). Migration 003_fix_profiles_rls.sql run karein.';
  }
  if (/permission denied|row-level security/i.test(message)) {
    return 'Profiles table par access nahi mila (RLS policy check karein).';
  }
  return message;
}

class AccessBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AccessBlockedError';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialCached = readCachedProfile();
  const [status, setStatus] = useState<AuthStatus>(initialCached ? 'signedIn' : 'loading');
  const [user, setUser] = useState<Profile | null>(initialCached);
  const [blockedReason, setBlockedReason] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [supabaseReady, setSupabaseReady] = useState<boolean>(() => isSupabaseCurrentlyReady());
  const [retryToken, setRetryToken] = useState(0);

  const mountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const activeProfilePromiseRef = useRef<Map<string, Promise<Profile>>>(new Map());
  const currentUserRef = useRef<Profile | null>(null);
  currentUserRef.current = user;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const fetchProfileRecord = useCallback(async (uid: string, email?: string): Promise<Profile> => {
    const inflight = activeProfilePromiseRef.current.get(uid);
    if (inflight) {
      return inflight;
    }

    const work = (async () => {
      const client = await withTimeout(
        getReadySupabase(),
        AUTH_TIMEOUT_MS,
        'Admin load nahi hua — connection timeout. Dobara koshish karein.'
      );
      if (!client) {
        throw new Error('Supabase connect nahi hai.');
      }

      const { data, error } = await withTimeout(
        Promise.resolve(
          client.from('profiles').select('id, full_name, role, is_active, created_at').eq('id', uid).maybeSingle()
        ),
        AUTH_TIMEOUT_MS,
        'Admin load nahi hua — profile check timeout ho gaya.'
      );

      if (error) {
        throw new Error(formatProfileFetchError(error.message));
      }

      if (!data) {
        throw new AccessBlockedError(
          'Access nahi hai — aap ka account is admin panel ke liye tayyar nahi hai.'
        );
      }

      const profile = data as Profile;
      if (!profile.is_active) {
        throw new AccessBlockedError('Aap ka account band hai — owner se rabta karein.');
      }
      if (profile.role !== 'owner') {
        throw new AccessBlockedError('Access nahi hai — ye admin panel sirf Owner account ke liye hai.');
      }

      return { ...profile, email: email ?? profile.email };
    })();

    activeProfilePromiseRef.current.set(uid, work);
    try {
      return await work;
    } finally {
      activeProfilePromiseRef.current.delete(uid);
    }
  }, []);

  const applySignedInSession = useCallback(
    async (identity: SessionIdentity | null, showLoadingState = false) => {
      const seq = ++requestSeqRef.current;

      if (!identity) {
        if (!mountedRef.current) return;
        setUser(null);
        writeCachedProfile(null);
        setBlockedReason(null);
        setAuthError(null);
        setStatus('signedOut');
        return;
      }

      // Avoid flicker if already signed in with the exact same active owner during token refresh
      const alreadySignedInSameUser =
        currentUserRef.current?.id === identity.uid &&
        currentUserRef.current?.is_active &&
        currentUserRef.current?.role === 'owner';

      if (showLoadingState && !alreadySignedInSameUser && mountedRef.current) {
        setStatus('loading');
      }

      try {
        const profile = await fetchProfileRecord(identity.uid, identity.email);
        if (!mountedRef.current || seq !== requestSeqRef.current) return;

        setAuthError(null);
        setBlockedReason(null);
        setUser((prev) => {
          if (
            prev &&
            prev.id === profile.id &&
            prev.role === profile.role &&
            prev.is_active === profile.is_active &&
            prev.full_name === profile.full_name &&
            prev.email === profile.email
          ) {
            return prev;
          }
          return profile;
        });
        writeCachedProfile(profile);
        setStatus('signedIn');
      } catch (err) {
        if (!mountedRef.current || seq !== requestSeqRef.current) return;
        const msg = err instanceof Error ? err.message : 'Admin load nahi hua — dobara koshish karein.';

        setUser(null);
        writeCachedProfile(null);
        if (err instanceof AccessBlockedError) {
          setAuthError(null);
          setBlockedReason(msg);
          setStatus('blocked');
        } else {
          setBlockedReason(null);
          setAuthError(msg);
          setStatus('signedOut');
        }
      }
    },
    [fetchProfileRecord]
  );

  useEffect(() => {
    let active = true;
    const unsubReady = subscribeSupabaseReady((ready) => {
      if (active) setSupabaseReady(ready);
    });
    let authUnsub: (() => void) | null = null;
    let deferredTimer: number | null = null;

    async function init() {
      if (active) {
        setStatus('loading');
        setAuthError(null);
      }

      try {
        const client = await withTimeout(
          getReadySupabase(),
          AUTH_TIMEOUT_MS,
          'Admin load nahi hua — server se rabta timeout ho gaya.'
        );
        if (!active) return;
        setSupabaseReady(Boolean(client));

        if (!client) {
          setUser(null);
          setBlockedReason(null);
          setAuthError(null);
          setStatus('signedOut');
          return;
        }

        // Single initial getSession() call
        const { data, error } = await withTimeout(
          client.auth.getSession(),
          AUTH_TIMEOUT_MS,
          'Admin load nahi hua — session check timeout ho gaya.'
        );
        if (!active) return;
        if (error) {
          throw new Error(error.message);
        }

        const sessionUser = data.session?.user;
        await applySignedInSession(
          sessionUser ? { uid: sessionUser.id, email: sessionUser.email ?? undefined } : null,
          false
        );

        if (!active) return;

        // Strictly synchronous onAuthStateChange callback (zero await/supabase queries inside)
        const { data: sub } = client.auth.onAuthStateChange((event, session) => {
          if (!active) return;
          if (event === 'INITIAL_SESSION') return;

          if (deferredTimer) window.clearTimeout(deferredTimer);
          const nextIdentity = session?.user
            ? { uid: session.user.id, email: session.user.email ?? undefined }
            : null;

          deferredTimer = window.setTimeout(() => {
            if (!active) return;
            void applySignedInSession(nextIdentity, false);
          }, 0);
        });
        authUnsub = () => sub.subscription.unsubscribe();
      } catch (err) {
        if (!active) return;
        setUser(null);
        setBlockedReason(null);
        setAuthError(
          err instanceof Error ? err.message : 'Admin load nahi hua — dobara koshish karein.'
        );
        setStatus('signedOut');
      }
    }

    void init();

    return () => {
      active = false;
      if (deferredTimer) window.clearTimeout(deferredTimer);
      unsubReady();
      authUnsub?.();
    };
  }, [applySignedInSession, retryToken]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new Error('Email aur password dono likhein.');
      }

      const client = await withTimeout(
        getReadySupabase(),
        AUTH_TIMEOUT_MS,
        'Server se rabta nahi ho saka. Dobara koshish karein.'
      );

      if (!client) {
        throw new Error('Supabase connect nahi hai.');
      }

      const { data, error } = await withTimeout(
        client.auth.signInWithPassword({
          email: cleanEmail,
          password,
        }),
        AUTH_TIMEOUT_MS,
        'Login request timeout ho gayi. Internet check karke dobara koshish karein.'
      );

      if (error) {
        if (/invalid login credentials/i.test(error.message)) {
          throw new Error('Email ya password ghalat hai.');
        }
        throw new Error(error.message);
      }
      if (!data.user) {
        throw new Error('Login nakam raha.');
      }

      await applySignedInSession(
        { uid: data.user.id, email: data.user.email ?? undefined },
        false
      );
    },
    [applySignedInSession]
  );

  const signOut = useCallback(async () => {
    requestSeqRef.current += 1;
    setBlockedReason(null);
    setAuthError(null);
    setUser(null);
    writeCachedProfile(null);
    setStatus('signedOut');

    const client = await getReadySupabase().catch(() => null);
    if (!client) return;
    try {
      await withTimeout(client.auth.signOut(), 4000, 'Sign out timeout');
    } catch {
      // local state already cleared
    }
  }, []);

  const retry = useCallback(() => {
    setRetryToken((n) => n + 1);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        status,
        user,
        loading: status === 'loading',
        blockedReason,
        authError,
        isConfigured: supabaseReady,
        signIn,
        signOut,
        retry,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
