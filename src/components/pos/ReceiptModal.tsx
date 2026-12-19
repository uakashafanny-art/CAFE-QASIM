import { useState } from 'react';
import { Bluetooth, CheckCircle2, Printer, X } from 'lucide-react';
import { usePrinter } from '../../context/PrinterContext';
import { useToast } from '../../context/ToastContext';
import { ReceiptPrintView } from '../../printing/ReceiptPrintView';
import type { Order, Settings } from '../../types/db';

interface ReceiptModalProps {
  order: Order | null;
  settings: Settings;
  title?: string;
  onClose: () => void;
  onNewBill?: () => void;
}

export function ReceiptModal({ order, settings, title, onClose, onNewBill }: ReceiptModalProps) {
  const { connected, printOrder } = usePrinter();
  const { showToast } = useToast();
  const [printing, setPrinting] = useState(false);
  const [copyType, setCopyType] = useState<'customer' | 'kitchen'>('customer');

  if (!order) return null;

  const handleBluetoothPrint = async () => {
    setPrinting(true);
    try {
      const res = await printOrder(order, settings, copyType);
      if (res.method === 'bluetooth') {
        showToast(
          copyType === 'kitchen'
            ? `Order #${order.order_no} Kitchen Copy (KOT) print ho gayi`
            : `Bill #${order.order_no} printer par bhej diya gaya`,
          'success'
        );
      } else {
        window.print();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Print failed', 'error');
    } finally {
      setPrinting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] bg-[var(--overlay-bg)] flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Receipt Preview"
        className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-5 shadow-2xl animate-sheet-up my-auto"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[var(--success)]" />
            <h2 className="text-lg font-black text-[var(--text)]">
              {title || `Bill #${order.order_no} Save Ho Gaya`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt modal"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[var(--citem-bg)] border border-[var(--border)] rounded-xl p-1 mb-3">
          <button
            type="button"
            onClick={() => setCopyType('customer')}
            className={`min-h-[44px] py-2 rounded-lg text-xs font-black cursor-pointer transition-colors ${
              copyType === 'customer'
                ? 'bg-[var(--accent-strong)] text-white'
                : 'text-[var(--soft)] hover:text-[var(--text)]'
            }`}
          >
            Customer Copy
          </button>
          <button
            type="button"
            onClick={() => setCopyType('kitchen')}
            className={`min-h-[44px] py-2 rounded-lg text-xs font-black cursor-pointer transition-colors ${
              copyType === 'kitchen'
                ? 'bg-[var(--accent-strong)] text-white'
                : 'text-[var(--soft)] hover:text-[var(--text)]'
            }`}
          >
            Kitchen Copy (KOT)
          </button>
        </div>

        <div className="max-h-[52vh] overflow-y-auto rounded-xl bg-[var(--bg)] p-3 border border-[var(--border)]">
          <ReceiptPrintView order={order} settings={settings} copyType={copyType} />
        </div>

        <div className="mt-2.5 text-[11px] font-bold text-center text-[var(--muted)]">
          {connected
            ? `Bluetooth printer connected (${settings.paper_width_mm}mm)`
            : `Browser Print fallback active (${settings.paper_width_mm}mm) — direct hardware printer test cafe PC par baqi hai.`}
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={handleBluetoothPrint}
            disabled={printing}
            className="inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm py-3 px-4 rounded-xl cursor-pointer disabled:opacity-50"
          >
            {connected ? <Bluetooth className="w-4 h-4 text-[var(--success)]" /> : <Printer className="w-4 h-4" />}
            <span>{printing ? 'Printing...' : 'Dobara Print'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm py-3 px-4 rounded-xl cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[var(--accent-strong)]" />
            <span>System Print</span>
          </button>
        </div>

        {onNewBill ? (
          <button
            type="button"
            onClick={onNewBill}
            className="w-full mt-3 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-base py-3.5 rounded-xl cursor-pointer"
          >
            Naya Bill Banayein
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full mt-3 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm py-3 rounded-xl cursor-pointer"
          >
            Band Karein
          </button>
        )}
      </div>
    </div>
  );
}
