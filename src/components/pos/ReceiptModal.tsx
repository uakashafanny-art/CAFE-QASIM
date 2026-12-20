import { useEffect, useState } from 'react';
import { Bluetooth, CheckCircle2, Download, MessageCircle, Phone, Printer, Share2, X } from 'lucide-react';
import { usePrinter } from '../../context/PrinterContext';
import { useToast } from '../../context/ToastContext';
import { buildCustomerOrderWhatsAppUrl } from '../../lib/customerPhoneWa';
import { buildWaiterWhatsAppUrl, downloadReceiptPng } from '../../lib/waiterReceipt';
import { ReceiptPrintView } from '../../printing/ReceiptPrintView';
import type { Order, Settings } from '../../types/db';

interface ReceiptModalProps {
  order: Order | null;
  settings: Settings;
  title?: string;
  mode?: 'admin' | 'customer';
  onClose: () => void;
  onNewBill?: () => void;
}

export function ReceiptModal({
  order,
  settings,
  title,
  mode = 'admin',
  onClose,
  onNewBill,
}: ReceiptModalProps) {
  const { connected, printOrder } = usePrinter();
  const { showToast } = useToast();
  const [printing, setPrinting] = useState(false);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [sharingPng, setSharingPng] = useState(false);
  const [copyType, setCopyType] = useState<'customer' | 'kitchen'>('customer');
  const [paperWidth, setPaperWidth] = useState<58 | 80>(settings.paper_width_mm === 58 ? 58 : 80);

  useEffect(() => {
    setPaperWidth(settings.paper_width_mm === 58 ? 58 : 80);
  }, [settings.paper_width_mm, order?.id]);

  if (!order) return null;

  const isCustomer = mode === 'customer';
  const effectiveSettings: Settings = { ...settings, paper_width_mm: paperWidth };
  const waiterWaUrl = buildWaiterWhatsAppUrl(order, effectiveSettings);
  const customerWaUrl = buildCustomerOrderWhatsAppUrl({
    phone: order.customer_phone,
    customerName: order.customer_name,
    orderNo: order.order_no,
    total: order.total,
    status: order.status,
    cafeName: effectiveSettings.cafe_name,
  });

  const handleBluetoothPrint = async () => {
    setPrinting(true);
    try {
      const res = await printOrder(order, effectiveSettings, copyType);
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

  const handleDownloadPng = async () => {
    if (downloadingPng) return;
    setDownloadingPng(true);
    try {
      await downloadReceiptPng(order, effectiveSettings);
      showToast('Receipt PNG download ho gayi.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Receipt PNG banana fail ho gaya', 'error');
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleSharePng = async () => {
    if (sharingPng) return;
    setSharingPng(true);
    try {
      const blob = await (await import('../../lib/waiterReceipt')).renderReceiptPngBlob(order, effectiveSettings);
      const file = new File([blob], `cafe-qasim-receipt-${order.order_no}.png`, { type: 'image/png' });
      const shareData: ShareData = {
        files: [file],
        title: `${effectiveSettings.cafe_name || 'Cafe Qasim'} — Order #${order.order_no}`,
        text: `Order #${order.order_no} receipt — ${formatRs(order.total)}`,
      };

      if (typeof navigator.share !== 'function' || (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] }))) {
        showToast('Is browser mein image share supported nahi; PNG download ki ja rahi hai.', 'info');
        await downloadReceiptPng(order, effectiveSettings);
        return;
      }

      await navigator.share(shareData);
      showToast('Receipt image share sheet mein attach kar di gayi.', 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      showToast(err instanceof Error ? err.message : 'Receipt image share nahi ho saki.', 'error');
    } finally {
      setSharingPng(false);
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
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="w-5 h-5 text-[var(--success)] shrink-0" />
            <h2 className="text-base sm:text-lg font-black text-[var(--text)] truncate">
              {title || (isCustomer ? `Order #${order.order_no || '—'} Receipt` : `Bill #${order.order_no} Save Ho Gaya`)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt modal"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Paper width selector (58mm / 80mm) */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-xs font-bold text-[var(--muted)]">Paper Size</span>
          <div className="inline-flex bg-[var(--citem-bg)] border border-[var(--border)] rounded-lg p-0.5">
            {([58, 80] as const).map((mm) => (
              <button
                key={mm}
                type="button"
                onClick={() => setPaperWidth(mm)}
                className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-black cursor-pointer transition-colors ${
                  paperWidth === mm
                    ? 'bg-[var(--accent-strong)] text-white'
                    : 'text-[var(--soft)] hover:text-[var(--text)]'
                }`}
              >
                {mm}mm
              </button>
            ))}
          </div>
        </div>

        {!isCustomer && (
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
        )}

        <div className="max-h-[45vh] overflow-y-auto rounded-xl bg-[var(--bg)] p-3 border border-[var(--border)]">
          <ReceiptPrintView
            order={order}
            settings={effectiveSettings}
            copyType={isCustomer ? 'customer' : copyType}
          />
        </div>

        {!isCustomer && order.customer_phone && (
          <div className="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-xs">
            <span className="font-bold text-[var(--muted)]">Customer:</span>
            {customerWaUrl ? (
              <a
                href={customerWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="admin-customer-wa-link"
                className="inline-flex items-center gap-1.5 text-[var(--success-text)] font-black hover:underline"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{order.customer_phone}</span>
              </a>
            ) : (
              <span className="inline-flex items-center gap-1 font-bold text-[var(--soft)]">
                <Phone className="w-3.5 h-3.5 shrink-0" />
                <span>{order.customer_phone}</span>
              </span>
            )}
          </div>
        )}

        {!isCustomer && (
          <div className="mt-2.5 text-[11px] font-bold text-center text-[var(--muted)]">
            {connected
              ? `Bluetooth printer connected (${paperWidth}mm)`
              : `Browser Print fallback active (${paperWidth}mm) — direct hardware printer test cafe PC par baqi hai.`}
          </div>
        )}

        {isCustomer ? (
          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              data-testid="receipt-modal-print-btn"
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm py-3 px-4 rounded-xl cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Receipt Print Karein ({paperWidth}mm)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm py-2.5 rounded-xl cursor-pointer"
            >
              Band Karein
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <button
                type="button"
                onClick={handleBluetoothPrint}
                disabled={printing}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm py-3 px-4 rounded-xl cursor-pointer disabled:opacity-50"
              >
                {connected ? <Bluetooth className="w-4 h-4 text-[var(--success)]" /> : <Printer className="w-4 h-4" />}
                <span>{printing ? 'Printing...' : 'Dobara Print'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                data-testid="receipt-modal-print-btn"
                className="min-h-[44px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-sm py-3 px-4 rounded-xl cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[var(--accent-strong)]" />
                <span>System Print</span>
              </button>
            </div>

            <div className="flex items-stretch gap-2 mt-2.5">
              <button
                type="button"
                onClick={() => void handleSharePng()}
                disabled={sharingPng}
                data-testid="receipt-modal-share-image-btn"
                title="Receipt image share karein"
                className="min-h-[46px] px-3.5 inline-flex items-center justify-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-xs rounded-xl cursor-pointer hover:opacity-90 disabled:opacity-50 shrink-0"
              >
                <Share2 className="w-4 h-4" />
                <span>{sharingPng ? '...' : 'Share Image'}</span>
              </button>
              <a
                href={waiterWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => showToast('Waiter WhatsApp chat direct khul rahi hai.', 'success')}
                data-testid="receipt-modal-waiter-wa-btn"
                className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] hover:opacity-90 font-black text-xs sm:text-sm py-2.5 px-4 rounded-xl cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Waiter ko WhatsApp par Receipt Bhejein</span>
              </a>
              <button
                type="button"
                onClick={() => void handleDownloadPng()}
                disabled={downloadingPng}
                title="Receipt PNG Download Karein"
                aria-label="Receipt PNG Download Karein"
                className="min-h-[46px] px-3.5 inline-flex items-center justify-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-xs rounded-xl cursor-pointer hover:opacity-90 disabled:opacity-50 shrink-0"
              >
                <Download className="w-4 h-4" />
                <span>{downloadingPng ? '...' : 'PNG'}</span>
              </button>
            </div>

            {onNewBill ? (
              <button
                type="button"
                onClick={onNewBill}
                className="w-full mt-2.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-base py-3.5 rounded-xl cursor-pointer"
              >
                Naya Bill Banayein
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="w-full mt-2.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm py-3 rounded-xl cursor-pointer"
              >
                Band Karein
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
