import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AlertTriangle, Loader2, LogOut, RotateCcw, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { status, user, authError, blockedReason, signOut, retry } = useAuth();

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col items-center justify-center gap-3 p-6">
        <Loader2 className="w-7 h-7 text-[var(--accent-strong)] animate-spin" />
        <div className="text-sm font-bold text-[var(--muted)]">Session check ho rahi hai...</div>
      </div>
    );
  }

  if (authError && !user) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-6 text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-[var(--accent-strong)] mx-auto" />
          <div>
            <h1 className="text-lg font-black text-[var(--text)]">Admin load nahi hua — dobara koshish karein</h1>
            <p className="text-xs text-[var(--muted)] mt-1.5">{authError}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs px-5 py-2.5 rounded-full cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'blocked') {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--danger-border)] shadow-[var(--card-shadow)] rounded-2xl p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[var(--danger)] mx-auto" />
          <div>
            <h1 className="text-xl font-black text-[var(--text)]">Access Nahi Hai</h1>
            <p className="text-sm text-[var(--danger-text)] mt-2">
              {blockedReason || 'Aap ka account is admin panel ke liye tayyar nahi hai.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs px-5 py-2.5 rounded-full cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout Karein</span>
            </button>
            <Link
              to="/"
              className="inline-block bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] font-bold text-xs px-5 py-2.5 rounded-full"
            >
              Customer Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status !== 'signedIn' || !user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (user.role !== 'owner' || !user.is_active) {
    return (
      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[var(--danger)] mx-auto" />
          <div>
            <h1 className="text-xl font-black text-[var(--text)]">Access Nahi Hai</h1>
            <p className="text-sm text-[var(--muted)] mt-2">
              Ye admin panel sirf Owner account ke liye hai.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs px-5 py-2.5 rounded-full cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout Karein</span>
            </button>
            <Link
              to="/"
              className="inline-block bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] font-bold text-xs px-5 py-2.5 rounded-full"
            >
              Customer Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
