import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { StaffRole } from '../../types/db';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: StaffRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#06231f] text-white flex items-center justify-center p-6">
        <div className="text-sm font-bold text-[#a7d8cb]">Session check ho rahi hai...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen bg-[#06231f] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-6 text-center">
          <ShieldAlert className="w-10 h-10 text-[#ef4444] mx-auto mb-3" />
          <h1 className="text-xl font-black text-white">Access Nahi Hai</h1>
          <p className="text-sm text-[#a7d8cb] mt-2">
            Ye hissa sirf Owner ke liye hai. Aap Cashier account se login hain.
          </p>
          <Link
            to="/admin"
            className="inline-block mt-5 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-sm px-6 py-3 rounded-full"
          >
            Dashboard Par Jayein
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
