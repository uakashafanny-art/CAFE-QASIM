import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { prefersReducedMotion } from '../../lib/motion';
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
      <div className="h-[154px] cq-shimmer" />
      <div className="p-3 space-y-2.5">
        <div className="h-4 w-3/4 rounded-md cq-shimmer" />
        <div className="h-3 w-full rounded-md cq-shimmer opacity-75" />
        <div className="flex items-center justify-between pt-1">
          <div className="h-5 w-16 rounded-md cq-shimmer" />
          <div className="h-9 w-20 rounded-[11px] cq-shimmer" />
        </div>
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
    <div className="text-center py-10 px-4 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-[var(--card-shadow)] cq-handoff-in">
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
          className="mt-3 cq-btn-squash inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-bold text-sm px-4 py-2 rounded-full transition-colors cursor-pointer"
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
  holdToConfirm = false,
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
  holdToConfirm?: boolean;
  children?: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const confirmedRef = useRef(false);

  const stopHold = () => {
    setHolding(false);
    setHoldProgress(0);
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      stopHold();
      confirmedRef.current = false;
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopHold();
    };
  }, [open, onCancel]);

  const startHold = () => {
    if (!holdToConfirm || loading || confirmedRef.current) return;
    if (prefersReducedMotion()) {
      confirmedRef.current = true;
      onConfirm();
      return;
    }
    const holdDurationMs = 850;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setHoldProgress(pct);
      if (pct >= 1) {
        confirmedRef.current = true;
        stopHold();
        onConfirm();
      } else {
        rafRef.current = window.requestAnimationFrame(tick);
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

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
        {holdToConfirm && (
          <p className="text-[11px] font-bold text-[var(--muted)] mt-2">
            Confirm karne ke liye button daba kar rakhein.
          </p>
        )}
        <div className="flex gap-3 mt-5 justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="min-h-[44px] px-4 py-2.5 rounded-full text-sm font-bold bg-[var(--surface-2)] text-[var(--soft)] hover:opacity-90 border border-[var(--border)] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!holdToConfirm) onConfirm();
            }}
            onPointerDown={holdToConfirm ? startHold : undefined}
            onPointerUp={holdToConfirm ? stopHold : undefined}
            onPointerLeave={holdToConfirm ? stopHold : undefined}
            onPointerCancel={holdToConfirm ? stopHold : undefined}
            onKeyDown={
              holdToConfirm
                ? (e) => {
                    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                      e.preventDefault();
                      startHold();
                    }
                  }
                : undefined
            }
            onKeyUp={
              holdToConfirm
                ? (e) => {
                    if (e.key === ' ' || e.key === 'Enter') stopHold();
                  }
                : undefined
            }
            disabled={loading}
            className={`relative overflow-hidden min-h-[44px] px-5 py-2.5 rounded-full text-sm font-extrabold text-white cursor-pointer disabled:opacity-50 select-none ${
              variant === 'danger'
                ? 'bg-[var(--danger)] hover:opacity-95'
                : 'bg-[var(--accent-strong)] hover:bg-[var(--accent)]'
            }`}
          >
            {holdToConfirm && (
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-black/25 origin-left transition-none pointer-events-none"
                style={{ transform: `scaleX(${holdProgress})` }}
              />
            )}
            <span className="relative z-10">
              {loading ? 'Wait...' : holding ? 'Daba kar rakhein...' : confirmLabel}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
