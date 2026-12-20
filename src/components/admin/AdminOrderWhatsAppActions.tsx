import { MessageCircle } from 'lucide-react';
import { buildCustomerDirectReceiptWhatsAppUrl } from '../../lib/waiterReceipt';
import type { Order, Settings } from '../../types/db';

interface AdminOrderWhatsAppActionsProps {
  order: Order;
  settings: Settings;
  compact?: boolean;
  testIdPrefix?: string;
}

export function AdminOrderWhatsAppActions({
  order,
  settings,
  compact = false,
  testIdPrefix = 'admin-wa',
}: AdminOrderWhatsAppActionsProps) {
  if (String(order.source) === 'pos' || !order.customer_phone) {
    return null;
  }

  const waUrl = buildCustomerDirectReceiptWhatsAppUrl(order, settings);
  if (!waUrl) return null;

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        data-testid={`${testIdPrefix}-receipt-btn`}
        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] hover:opacity-90 font-black text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-opacity"
      >
        <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Receipt WhatsApp par Bhejein</span>
      </a>
    </div>
  );
}
