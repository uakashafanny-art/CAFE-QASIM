import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Lock, LogIn, LogOut, RotateCcw } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { ThemeToggleButton } from '../../components/ui/ThemeToggleButton';
import { useAuth } from '../../context/AuthContext';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

export default function LoginPage() {
  const { status, user, blockedReason, authError, isConfigured, signIn, signOut, retry } =
    useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    document.title = 'Cafe Qasim';
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = window.setInterval(() => {
      setLockSeconds((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [lockSeconds]);

  if (status === 'signedIn' && user && user.role === 'owner' && user.is_active) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submittingRef.current || lockSeconds > 0) return;
    submittingRef.current = true;
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      setFailedAttempts(0);
    } catch (err) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      if (nextFails >= MAX_FAILED_ATTEMPTS) {
        setLockSeconds(LOCKOUT_SECONDS);
        setFailedAttempts(0);
        setError(`Bohot zyada ghalat koshishein. ${LOCKOUT_SECONDS} second baad dobara koshish karein.`);
      } else {
        setError(err instanceof Error ? err.message : 'Login nakam raha.');
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const visibleError = error || (status === 'blocked' ? blockedReason : null) || authError;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4 transition-colors relative">
      <div className="fixed top-4 right-4 z-20">
        <ThemeToggleButton />
      </div>

      <div className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#f97316]/15 text-[var(--accent-strong)] flex items-center justify-center mx-auto mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-black text-[var(--text)]">
            CAFE <span className="text-[var(--accent-light)]">QASIM</span>
          </h1>
          <p className="text-xs text-[var(--muted)] mt-1">Sign in to continue</p>
        </div>

        {!isConfigured && (
          <div
            role="status"
            className="mb-4 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--price)] text-xs font-bold p-3.5 rounded-xl flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--accent-strong)]" />
            <span>Server connection tayyar nahi hai. Configuration check karein.</span>
          </div>
        )}

        {status === 'loading' && (
          <div className="mb-4 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] text-xs font-bold p-3 rounded-xl flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-[var(--accent-strong)] animate-spin shrink-0" />
            <span>Loading...</span>
          </div>
        )}

        {visibleError && (
          <div
            role="alert"
            className="mb-4 bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger-text)] text-xs font-bold p-3.5 rounded-xl space-y-2.5"
          >
            <p>{visibleError}</p>
            <div className="flex flex-wrap gap-2">
              {status === 'blocked' && (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 bg-[var(--danger)] hover:opacity-90 text-white px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout Karein</span>
                </button>
              )}
              {authError && (
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Dobara Check Karein</span>
                </button>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-bold text-[var(--soft)] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@cafeqasim.pk"
              required
              className="w-full px-4 py-3 rounded-xl bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-bold text-[var(--soft)] mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-4 py-3 rounded-xl bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || status === 'loading' || !isConfigured || lockSeconds > 0}
            className="w-full inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black py-3.5 rounded-full text-sm cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            <span>
              {lockSeconds > 0
                ? `Intezar karein (${lockSeconds}s)`
                : submitting
                  ? 'Login Ho Raha Hai...'
                  : 'Login Karein'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
