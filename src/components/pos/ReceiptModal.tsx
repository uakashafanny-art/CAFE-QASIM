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

  if (!order) return null;

  const handleBluetoothPrint = async () => {
    setPrinting(true);
    try {
      const res = await printOrder(order, settings);
      if (res.method === 'bluetooth') {
        showToast(`Bill #${order.order_no} printer par bhej diya gaya`, 'success');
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
      className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Receipt Preview"
        className="w-full max-w-md bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 shadow-2xl animate-sheet-up my-auto"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-[#22c55e]" />
            <h2 className="text-lg font-black text-white">
              {title || `Bill #${order.order_no} Save Ho Gaya`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt modal"
            className="p-1.5 rounded-lg text-[#a7d8cb] hover:text-white hover:bg-[#0b453c] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto rounded-xl bg-[#06231f] p-3 border border-[#0e5a4d]">
          <ReceiptPrintView order={order} settings={settings} />
        </div>

        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <button
            type="button"
            onClick={handleBluetoothPrint}
            disabled={printing}
            className="inline-flex items-center justify-center gap-2 bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold text-sm py-3 px-4 rounded-xl cursor-pointer disabled:opacity-50"
          >
            {connected ? <Bluetooth className="w-4 h-4 text-[#86efac]" /> : <Printer className="w-4 h-4" />}
            <span>{printing ? 'Printing...' : 'Dobara Print'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold text-sm py-3 px-4 rounded-xl cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#fb923c]" />
            <span>System Print</span>
          </button>
        </div>

        {onNewBill ? (
          <button
            type="button"
            onClick={onNewBill}
            className="w-full mt-3 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-base py-3.5 rounded-xl cursor-pointer"
          >
            Naya Bill Banayein
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full mt-3 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-sm py-3 rounded-xl cursor-pointer"
          >
            Band Karein
          </button>
        )}
      </div>
    </div>
  );
}
