import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getReadySupabase,
  isSupabaseCurrentlyReady,
  subscribeSupabaseReady,
} from '../lib/supabaseClient';
import { loadMockDb } from '../services/mockStore';
import type { Profile, StaffRole } from '../types/db';

const MOCK_SESSION_KEY = 'cafe_qasim_mock_session_v1';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signInMockRole: (role: StaffRole) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [supabaseReady, setSupabaseReady] = useState<boolean>(() => isSupabaseCurrentlyReady());

  const loadSupabaseProfile = useCallback(async (uid: string, email?: string) => {
    const client = await getReadySupabase();
    if (!client) return null;
    const { data, error } = await client.from('profiles').select('*').eq('id', uid).single();
    if (error || !data) {
      await client.auth.signOut();
      throw new Error('Staff profile nahi mila. Owner se rabta karein.');
    }
    const profile = data as Profile;
    if (!profile.is_active) {
      await client.auth.signOut();
      throw new Error('Aap ka account band hai.');
    }
    return { ...profile, email: email ?? profile.email };
  }, []);

  useEffect(() => {
    let active = true;
    const unsubReady = subscribeSupabaseReady((ready) => {
      if (active) setSupabaseReady(ready);
    });
    let authUnsub: (() => void) | null = null;

    async function init() {
      const client = await getReadySupabase();
      if (active) setSupabaseReady(Boolean(client));

      if (!client) {
        try {
          const raw = localStorage.getItem(MOCK_SESSION_KEY);
          if (raw && active) {
            const parsed = JSON.parse(raw) as Profile;
            const db = loadMockDb();
            const current = db.staff.find((s) => s.id === parsed.id);
            if (current && current.is_active) {
              setUser(current);
            } else {
              localStorage.removeItem(MOCK_SESSION_KEY);
            }
          }
        } catch {
          // ignore
        } finally {
          if (active) setLoading(false);
        }
        return;
      }

      try {
        const { data } = await client.auth.getSession();
        if (data.session?.user && active) {
          const profile = await loadSupabaseProfile(data.session.user.id, data.session.user.email);
          if (active) setUser(profile);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }

      if (active) {
        const { data: sub } = client.auth.onAuthStateChange(async (_event, session) => {
          if (!session?.user) {
            setUser(null);
            return;
          }
          try {
            const profile = await loadSupabaseProfile(session.user.id, session.user.email);
            setUser(profile);
          } catch {
            setUser(null);
          }
        });
        authUnsub = () => sub.subscription.unsubscribe();
      }
    }

    init();

    return () => {
      active = false;
      unsubReady();
      authUnsub?.();
    };
  }, [loadSupabaseProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        throw new Error('Email aur password dono likhein.');
      }

      const client = await getReadySupabase();
      if (!client) {
        const db = loadMockDb();
        const found = db.staff.find((s) => (s.email ?? '').toLowerCase() === cleanEmail);
        if (!found) {
          throw new Error('Demo mode mein sirf owner@cafeqasim.pk ya cashier@cafeqasim.pk use karein.');
        }
        if (!found.is_active) {
          throw new Error('Aap ka account band hai.');
        }
        localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(found));
        setUser(found);
        return;
      }

      const { data, error } = await client.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) throw new Error(error.message);
      if (!data.user) throw new Error('Login nakam raha.');
      const profile = await loadSupabaseProfile(data.user.id, data.user.email);
      setUser(profile);
    },
    [loadSupabaseProfile]
  );

  const signInMockRole = useCallback(async (role: StaffRole) => {
    const db = loadMockDb();
    const found = db.staff.find((s) => s.role === role && s.is_active);
    if (!found) {
      throw new Error(`${role} profile active nahi hai.`);
    }
    localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(found));
    setUser(found);
  }, []);

  const signOut = useCallback(async () => {
    const client = await getReadySupabase();
    if (!client) {
      localStorage.removeItem(MOCK_SESSION_KEY);
      setUser(null);
      return;
    }
    await client.auth.signOut();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured: supabaseReady,
        signIn,
        signInMockRole,
        signOut,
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
