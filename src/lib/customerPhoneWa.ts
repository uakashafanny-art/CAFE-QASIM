import { formatRs } from './format';
import type { OrderStatus } from '../types/db';

const ALLOWED_PHONE_CHARS_RE = /^[0-9+\-()\s.]+$/;

/**
 * Formats a customer phone number into international WhatsApp digits (e.g. "923001234567").
 * Returns null if the number is empty or invalid so callers can render plain text instead of a broken link.
 */
export function formatCustomerWaDigits(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!ALLOWED_PHONE_CHARS_RE.test(trimmed)) return null;

  const hasExplicitIntlPrefix = trimmed.startsWith('+') || trimmed.startsWith('00');
  let digits = trimmed.replace(/[^0-9]/g, '');
  if (!digits || /^0+$/.test(digits)) return null;

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Handle "+92 0300 1234567" typo where leading 0 follows 92
  if (digits.startsWith('920') && digits.length >= 12) {
    digits = `92${digits.slice(3)}`;
  } else if (digits.startsWith('0') && digits.length >= 10 && digits.length <= 11) {
    digits = `92${digits.slice(1)}`;
  } else if (digits.length === 10 && digits.startsWith('3')) {
    digits = `92${digits}`;
  }

  if (/^0+$/.test(digits)) return null;

  if (digits.startsWith('92')) {
    // Pakistani mobile: strictly 92 + 3xx + 7 digits = 12 digits
    if (digits.startsWith('923')) {
      return /^923\d{9}$/.test(digits) ? digits : null;
    }
    // Pakistani landline: 92 + 2-3 digit city code + 6-8 digit number = 11-12 digits
    return /^92[1-9]\d{8,9}$/.test(digits) ? digits : null;
  }

  // Non-Pakistan international number only allowed with explicit + or 00 prefix
  if (hasExplicitIntlPrefix && digits.length >= 10 && digits.length <= 15) {
    return digits;
  }

  return null;
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  new: 'New (Confirmation pending)',
  preparing: 'Preparing (Kitchen mein tayyar)',
  ready: 'Ready',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export interface CustomerOrderWhatsAppParams {
  phone?: string | null;
  customerName?: string | null;
  orderNo?: number | null;
  total?: number | null;
  status?: OrderStatus | string | null;
  cafeName?: string | null;
}

export function buildCustomerOrderWhatsAppMessage(
  params: CustomerOrderWhatsAppParams
): string {
  const cafe = params.cafeName?.trim() || 'Cafe Qasim';
  const name = params.customerName?.trim() || '';
  const greeting = name ? `Assalam-o-Alaikum ${name}!` : 'Assalam-o-Alaikum!';

  const orderParts: string[] = [];
  if (typeof params.orderNo === 'number' && Number.isFinite(params.orderNo) && params.orderNo > 0) {
    orderParts.push(`Order #${params.orderNo}`);
  }
  if (typeof params.total === 'number' && Number.isFinite(params.total) && params.total >= 0) {
    orderParts.push(`Total: ${formatRs(params.total)}`);
  }
  if (params.status) {
    const statusText = ORDER_STATUS_LABELS[params.status] ?? String(params.status);
    orderParts.push(`Status: ${statusText}`);
  }

  if (orderParts.length === 0) {
    return `${greeting} ${cafe} se aap ke order ke baare mein rabta kar rahe hain.`;
  }

  const [orderHead, ...metaParts] = orderParts;
  const metaSuffix = metaParts.length > 0 ? ` (${metaParts.join(', ')})` : '';
  return `${greeting} ${cafe} se aap ke ${orderHead}${metaSuffix} ke baare mein rabta kar rahe hain.`;
}

export function buildCustomerOrderWhatsAppUrl(
  params: CustomerOrderWhatsAppParams
): string | null {
  const digits = formatCustomerWaDigits(params.phone);
  if (!digits) return null;
  const message = buildCustomerOrderWhatsAppMessage(params);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerCustomWhatsAppUrl(
  phone: string | null | undefined,
  text: string
): string | null {
  const digits = formatCustomerWaDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
