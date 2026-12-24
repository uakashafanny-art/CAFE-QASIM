import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastMessage {
  id: number;
  text: string;
  variant: ToastVariant;
  exiting?: boolean;
}

interface ToastContextValue {
  showToast: (text: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, variant: ToastVariant = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setToasts((prev) => [...prev.slice(-3), { id, text, variant, exiting: false }]);

    window.setTimeout(() => {
      setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
    }, 2400);

    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2650);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        data-testid="toast-stack"
        className="fixed top-[4.5rem] left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2 items-center pointer-events-none max-w-[92vw]"
      >
        {toasts.map((t, idx) => {
          const depthFromTop = toasts.length - 1 - idx;
          const stackScale = Math.max(0.92, 1 - depthFromTop * 0.035);
          const stackOpacity = Math.max(0.76, 1 - depthFromTop * 0.1);
          const style =
            t.variant === 'error'
              ? 'bg-[var(--danger)] text-white'
              : t.variant === 'success'
              ? 'bg-[var(--success)] text-[var(--success-fg)]'
              : 'bg-[var(--toast-info-bg)] text-[var(--toast-info-text)]';
          const Icon =
            t.variant === 'error'
              ? AlertCircle
              : t.variant === 'success'
              ? CheckCircle2
              : Info;
          return (
            <div
              key={t.id}
              data-testid="toast-item"
              style={{
                transform: `scale(${stackScale})`,
                opacity: t.exiting ? undefined : stackOpacity,
              }}
              className={`${style} inline-flex items-center gap-2 font-bold text-sm px-4 py-2.5 rounded-full shadow-2xl transition-[transform,opacity] duration-200 ${
                t.exiting ? 'cq-toast-out' : 'cq-toast-in'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.text}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
