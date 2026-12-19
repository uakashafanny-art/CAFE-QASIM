import React, { createContext, useCallback, useContext, useState } from 'react';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastMessage {
  id: number;
  text: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (text: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((text: string, variant: ToastVariant = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed top-[4.5rem] left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2 items-center pointer-events-none max-w-[92vw]"
      >
        {toasts.map((t) => {
          const style =
            t.variant === 'error'
              ? 'bg-[var(--danger)] text-white'
              : t.variant === 'success'
              ? 'bg-[var(--success)] text-[var(--success-fg)]'
              : 'bg-[var(--toast-info-bg)] text-[var(--toast-info-text)]';
          return (
            <div
              key={t.id}
              className={`${style} font-bold text-sm px-5 py-2.5 rounded-full shadow-2xl animate-sheet-up`}
            >
              {t.text}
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
