import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import type { OrderStatus } from '../../types/db';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, { bg: string; label: string }> = {
    new: { bg: 'bg-[#f97316]/20 text-[#fb923c] border-[#f97316]/40', label: 'New' },
    preparing: { bg: 'bg-[#eab308]/20 text-[#fde047] border-[#eab308]/40', label: 'Preparing' },
    ready: { bg: 'bg-[#2dd4bf]/20 text-[#5eead4] border-[#2dd4bf]/40', label: 'Ready' },
    out_for_delivery: {
      bg: 'bg-[#38bdf8]/20 text-[#7dd3fc] border-[#38bdf8]/40',
      label: 'Out for Delivery',
    },
    delivered: { bg: 'bg-[#22c55e]/20 text-[#86efac] border-[#22c55e]/40', label: 'Delivered' },
    completed: { bg: 'bg-[#22c55e]/20 text-[#86efac] border-[#22c55e]/40', label: 'Completed' },
    cancelled: { bg: 'bg-[#ef4444]/20 text-[#fca5a5] border-[#ef4444]/40', label: 'Cancelled' },
  };
  const cfg = styles[status] ?? styles.new;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${cfg.bg}`}
    >
      {cfg.label}
    </span>
  );
}

export function SkeletonCard() {
  return (
    <div className="bg-[#0a3a32] rounded-2xl overflow-hidden border border-[#0e5a4d]/60">
      <div className="h-32 bg-[#0b453c]/70 animate-pulse" />
      <div className="p-3 space-y-2">
        <div className="h-4 w-3/4 bg-[#0b453c]/70 rounded animate-pulse" />
        <div className="h-3 w-full bg-[#0b453c]/50 rounded animate-pulse" />
        <div className="h-8 w-1/2 bg-[#0b453c]/70 rounded animate-pulse" />
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-10 px-4 bg-[#08302a] border border-[#0e5a4d] rounded-2xl">
      {icon && <div className="flex justify-center mb-3 text-[#a7d8cb]">{icon}</div>}
      <p className="text-base font-bold text-white">{title}</p>
      {description && <p className="text-sm text-[#a7d8cb] mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="text-center py-8 px-4 bg-[#08302a] border border-[#ef4444]/40 rounded-2xl">
      <AlertTriangle className="w-8 h-8 text-[#ef4444] mx-auto mb-2" />
      <p className="text-sm font-bold text-white">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-2 bg-[#f97316] hover:bg-[#fb923c] text-white font-bold text-sm px-4 py-2 rounded-full transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Dobara Koshish Karein
        </button>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  children,
  onConfirm,
  onCancel,
  loading = false,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  children?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/75 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 shadow-2xl animate-sheet-up"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 id="confirm-dialog-title" className="text-lg font-extrabold text-white">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[#a7d8cb] hover:text-white hover:bg-[#0b453c] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-[#d7f0e8] mt-2 leading-relaxed">{message}</p>
        {children && <div className="mt-3">{children}</div>}
        <div className="flex gap-3 mt-5 justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-full text-sm font-bold bg-[#0b453c] text-[#d7f0e8] hover:bg-[#0e5a4d] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2.5 rounded-full text-sm font-extrabold text-white cursor-pointer disabled:opacity-50 ${
              variant === 'danger' ? 'bg-[#ef4444] hover:bg-[#dc2626]' : 'bg-[#f97316] hover:bg-[#fb923c]'
            }`}
          >
            {loading ? 'Wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
