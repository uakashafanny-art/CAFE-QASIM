import React, { useEffect } from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import type { OrderStatus } from '../../types/db';

export function StatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, { bg: string; label: string }> = {
    new: {
      bg: 'bg-[#f97316]/15 text-[var(--price)] border-[#f97316]/40',
      label: 'New',
    },
    preparing: {
      bg: 'bg-[var(--warning-soft)] text-[var(--warning-text)] border-[var(--warning-border)]',
      label: 'Preparing',
    },
    ready: {
      bg: 'bg-[var(--ready-soft)] text-[var(--ready-text)] border-[var(--ready-border)]',
      label: 'Ready',
    },
    out_for_delivery: {
      bg: 'bg-[var(--info-soft)] text-[var(--info-text)] border-[var(--info-border)]',
      label: 'Out for Delivery',
    },
    delivered: {
      bg: 'bg-[var(--success-soft)] text-[var(--success-text)] border-[var(--success-border)]',
      label: 'Delivered',
    },
    completed: {
      bg: 'bg-[var(--success-soft)] text-[var(--success-text)] border-[var(--success-border)]',
      label: 'Completed',
    },
    cancelled: {
      bg: 'bg-[var(--danger-soft)] text-[var(--danger-text)] border-[var(--danger-border)]',
      label: 'Cancelled',
    },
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
    <div className="bg-[var(--card)] rounded-[18px] overflow-hidden border border-[var(--border)] shadow-[var(--card-shadow)]">
      <div className="h-32 bg-[var(--skeleton-bg)] animate-pulse" />
      <div className="p-3 space-y-2">
        <div className="h-4 w-3/4 bg-[var(--skeleton-bg)] rounded animate-pulse" />
        <div className="h-3 w-full bg-[var(--skeleton-bg)] opacity-70 rounded animate-pulse" />
        <div className="h-8 w-1/2 bg-[var(--skeleton-bg)] rounded animate-pulse" />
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
    <div className="text-center py-10 px-4 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-[var(--card-shadow)]">
      {icon && <div className="flex justify-center mb-3 text-[var(--muted)]">{icon}</div>}
      <p className="text-base font-bold text-[var(--text)]">{title}</p>
      {description && <p className="text-sm text-[var(--muted)] mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="text-center py-8 px-4 bg-[var(--surface)] border border-[var(--danger-border)] rounded-2xl shadow-[var(--card-shadow)]">
      <AlertTriangle className="w-8 h-8 text-[var(--danger)] mx-auto mb-2" />
      <p className="text-sm font-bold text-[var(--text)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-bold text-sm px-4 py-2 rounded-full transition-colors cursor-pointer"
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
      className="fixed inset-0 z-[100] bg-[var(--overlay-bg)] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 shadow-2xl animate-sheet-up"
      >
        <div className="flex items-start justify-between gap-3">
          <h3 id="confirm-dialog-title" className="text-lg font-extrabold text-[var(--text)]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-[var(--soft)] mt-2 leading-relaxed">{message}</p>
        {children && <div className="mt-3">{children}</div>}
        <div className="flex gap-3 mt-5 justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 rounded-full text-sm font-bold bg-[var(--surface-2)] text-[var(--soft)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2.5 rounded-full text-sm font-extrabold text-white cursor-pointer disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-[var(--danger)] hover:opacity-90'
                : 'bg-[var(--accent-strong)] hover:bg-[var(--accent)]'
            }`}
          >
            {loading ? 'Wait...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
