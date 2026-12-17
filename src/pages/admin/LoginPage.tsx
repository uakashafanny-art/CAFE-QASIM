import React, { useState } from 'react';
import { Lock, LogIn } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
  const { user, isConfigured, signIn, signInMockRole } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login nakam raha.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: 'owner' | 'cashier') => {
    setError(null);
    setSubmitting(true);
    try {
      await signInMockRole(role);
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login fail ho gaya.');
    } finally {
      setSubmitting(false);
    }
  };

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
          <p className="text-xs text-[#a7d8cb] mt-1">Staff & Counter POS Login</p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 bg-[#ef4444]/15 border border-[#ef4444]/50 text-[#fecaca] text-xs font-bold p-3 rounded-xl"
          >
            {error}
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
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full px-4 py-3 rounded-xl bg-[#06231f] border-2 border-[#0e5a4d] focus:border-[#f97316] text-white text-base outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black py-3.5 rounded-full text-sm cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Login Ho Raha Hai...' : 'Login Karein'}</span>
          </button>
        </form>

        {!isConfigured && (
          <div className="mt-6 pt-5 border-t border-[#0e5a4d]">
            <p className="text-xs text-[#a7d8cb] text-center mb-3">
              Supabase connect nahi hai — Demo Mode quick login:
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDemoLogin('owner')}
                disabled={submitting}
                className="bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold text-xs py-2.5 px-3 rounded-xl cursor-pointer"
              >
                Demo: Owner
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('cashier')}
                disabled={submitting}
                className="bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold text-xs py-2.5 px-3 rounded-xl cursor-pointer"
              >
                Demo: Cashier
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 text-center space-y-1">
          <p className="text-[11px] text-[#a7d8cb]">Password bhool gaye? Owner se rabta karein.</p>
          <Link to="/" className="inline-block text-xs font-bold text-[#fb923c] hover:underline">
            Customer Website Par Jayein
          </Link>
        </div>
      </div>
    </div>
  );
}
