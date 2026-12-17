import React, { useRef, useState } from 'react';
import { AlertCircle, Loader2, Lock, LogIn, LogOut, RotateCcw } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { status, user, blockedReason, authError, isConfigured, signIn, signOut, retry } =
    useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  if (status === 'signedIn' && user && user.role === 'owner' && user.is_active) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submittingRef.current) return;
    submittingRef.current = true;
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login nakam raha.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const visibleError = error || (status === 'blocked' ? blockedReason : null) || authError;

  return (
    <div className="min-h-screen bg-[#06231f] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#08302a] border border-[#0e5a4d] rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#f97316]/20 text-[#fb923c] flex items-center justify-center mx-auto mb-3">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="font-display text-2xl font-black text-white">
            CAFE <span className="text-[#fb923c]">QASIM</span> Admin
          </h1>
          <p className="text-xs text-[#a7d8cb] mt-1">Owner Login &amp; Counter POS</p>
        </div>

        {!isConfigured && (
          <div
            role="status"
            className="mb-4 bg-[#0b453c] border border-[#0e5a4d] text-[#fdba74] text-xs font-bold p-3.5 rounded-xl flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#fb923c]" />
            <span>Supabase connect nahi hai. Admin login ke liye Supabase configuration check karein.</span>
          </div>
        )}

        {status === 'loading' && (
          <div className="mb-4 bg-[#0b453c] border border-[#0e5a4d] text-[#d7f0e8] text-xs font-bold p-3 rounded-xl flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-[#fb923c] animate-spin shrink-0" />
            <span>Session check ho rahi hai...</span>
          </div>
        )}

        {visibleError && (
          <div
            role="alert"
            className="mb-4 bg-[#ef4444]/15 border border-[#ef4444]/50 text-[#fecaca] text-xs font-bold p-3.5 rounded-xl space-y-2.5"
          >
            <p>{visibleError}</p>
            <div className="flex flex-wrap gap-2">
              {status === 'blocked' && (
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 bg-[#ef4444]/25 hover:bg-[#ef4444]/40 text-white px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout Karein</span>
                </button>
              )}
              {authError && (
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex items-center gap-1.5 bg-[#0b453c] hover:bg-[#0e5a4d] text-white px-3 py-1.5 rounded-lg text-[11px] font-black cursor-pointer"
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
            <label htmlFor="login-email" className="block text-xs font-bold text-[#d7f0e8] mb-1.5">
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
              className="w-full px-4 py-3 rounded-xl bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-bold text-[#d7f0e8] mb-1.5">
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
              className="w-full px-4 py-3 rounded-xl bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || status === 'loading' || !isConfigured}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black py-3.5 rounded-full text-sm cursor-pointer"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LogIn className="w-4 h-4" />
            )}
            <span>{submitting ? 'Login Ho Raha Hai...' : 'Login Karein'}</span>
          </button>
        </form>

        <div className="mt-5 text-center space-y-1.5">
          <p className="text-[11px] text-[#a7d8cb]">Password bhool gaye? Owner se rabta karein.</p>
          <Link to="/" className="inline-block text-xs font-bold text-[#fb923c] hover:underline">
            ← Website par wapas jayein
          </Link>
        </div>
      </div>
    </div>
  );
}
