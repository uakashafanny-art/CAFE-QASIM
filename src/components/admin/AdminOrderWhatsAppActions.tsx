import { useState } from 'react';
import { FileImage, Info, MessageCircle } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import {
  buildCustomerDirectReceiptWhatsAppUrl,
  buildWaiterWhatsAppUrl,
  shareReceiptFileViaWebShare,
} from '../../lib/waiterReceipt';
import type { Order, Settings } from '../../types/db';

interface AdminOrderWhatsAppActionsProps {
  order: Order;
  settings: Settings;
  audience?: 'customer' | 'waiter' | 'both';
  compact?: boolean;
  testIdPrefix?: string;
}

export function AdminOrderWhatsAppActions({
  order,
  settings,
  audience = 'both',
  compact = false,
  testIdPrefix = 'admin-wa',
}: AdminOrderWhatsAppActionsProps) {
  const { showToast } = useToast();
  const [sharingRecipient, setSharingRecipient] = useState<'customer' | 'waiter' | null>(null);
  const [unsupportedNotice, setUnsupportedNotice] = useState<{
    recipient: 'customer' | 'waiter';
    message: string;
  } | null>(null);

  const customerDirectUrl = buildCustomerDirectReceiptWhatsAppUrl(order, settings);
  const waiterDirectUrl = buildWaiterWhatsAppUrl(order, settings);

  const handleFileShare = async (recipient: 'customer' | 'waiter') => {
    if (sharingRecipient) return;
    setSharingRecipient(recipient);
    setUnsupportedNotice(null);
    try {
      const outcome = await shareReceiptFileViaWebShare({
        order,
        settings,
        recipient,
      });

      if (outcome.status === 'shared') {
        showToast(
          'Receipt PNG file attach ho gayi — share sheet se WhatsApp select karke bhej dein.',
          'success'
        );
      } else if (outcome.status === 'unsupported') {
        setUnsupportedNotice({ recipient, message: outcome.reason });
        showToast(outcome.reason, 'info');
      }
      // If outcome.status === 'cancelled', stay silent — do not show any error toast or alert.
    } catch {
      const fallbackMsg =
        'Receipt file share karne mein masla aaya. Direct WhatsApp button use karein.';
      setUnsupportedNotice({ recipient, message: fallbackMsg });
      showToast(fallbackMsg, 'info');
    } finally {
      setSharingRecipient(null);
    }
  };

  const renderPair = (recipient: 'customer' | 'waiter') => {
    const isCustomer = recipient === 'customer';
    const isBusy = sharingRecipient === recipient;
    const directUrl = isCustomer ? customerDirectUrl : waiterDirectUrl;
    const directLabel = isCustomer ? 'Customer ko Direct WhatsApp' : 'Waiter ko Direct WhatsApp';
    const heading = isCustomer ? 'Customer WhatsApp' : 'Waiter WhatsApp';
    const showNotice = unsupportedNotice?.recipient === recipient;

    return (
      <div
        key={recipient}
        className={
          compact
            ? 'space-y-1.5'
            : 'rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3 space-y-2'
        }
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-black uppercase tracking-wide text-[var(--muted)]">
            {heading}
          </span>
          {isCustomer && !directUrl && (
            <span className="text-[11px] font-bold text-[var(--muted)]">
              Customer number darj nahi
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-stretch gap-2">
          <button
            type="button"
            disabled={sharingRecipient !== null}
            onClick={() => void handleFileShare(recipient)}
            data-testid={`${testIdPrefix}-${recipient}-share-file-btn`}
            className="flex-1 min-w-[205px] min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs px-3.5 py-2.5 rounded-xl cursor-pointer transition-colors disabled:opacity-60"
          >
            <FileImage className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isBusy ? 'Receipt PNG Tayyar Ho Raha Hai...' : 'Receipt File WhatsApp par Bhejein'}
            </span>
          </button>

          {directUrl ? (
            <a
              href={directUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                setUnsupportedNotice(null);
                showToast(`${directLabel} chat direct khul rahi hai.`, 'success');
              }}
              data-testid={`${testIdPrefix}-${recipient}-direct-wa-btn`}
              className="flex-1 min-w-[205px] min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] hover:opacity-90 font-black text-xs px-3.5 py-2.5 rounded-xl cursor-pointer transition-opacity"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{directLabel}</span>
            </a>
          ) : (
            <button
              type="button"
              disabled
              title="Direct WhatsApp ke liye sahi customer phone number zaroori hai"
              data-testid={`${testIdPrefix}-${recipient}-direct-wa-disabled`}
              className="flex-1 min-w-[205px] min-h-[44px] inline-flex items-center justify-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--muted)] font-bold text-xs px-3.5 py-2.5 rounded-xl opacity-55 cursor-not-allowed"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{directLabel}</span>
            </button>
          )}
        </div>

        <p className="text-[11px] leading-snug text-[var(--muted)] font-medium">
          File attach wale mein share sheet se WhatsApp select karna hoga; Direct WhatsApp mein
          file attach nahi hoti.
        </p>

        {showNotice && unsupportedNotice && (
          <div
            role="status"
            aria-live="polite"
            data-testid={`${testIdPrefix}-${recipient}-unsupported-note`}
            className="flex items-start gap-2 rounded-lg bg-[var(--warning-soft)] border border-[var(--warning-border)] text-[var(--warning-text)] px-3 py-2 text-xs font-bold leading-snug"
          >
            <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{unsupportedNotice.message}</span>
          </div>
        )}
      </div>
    );
  };

  if (audience === 'customer') return renderPair('customer');
  if (audience === 'waiter') return renderPair('waiter');

  return (
    <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
      {renderPair('customer')}
      {renderPair('waiter')}
    </div>
  );
}
