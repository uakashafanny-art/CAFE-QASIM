import { DEFAULT_WA_PHONE, normalizeWaPhone } from './customerHelpers';
import { formatCustomerWaDigits } from './customerPhoneWa';
import { formatPktDateTime, formatRs } from './format';
import type { Order, Settings } from '../types/db';

const RECEIPT_STATUS_LABELS: Record<string, string> = {
  new: 'New (Confirmation pending)',
  preparing: 'Confirmed / Preparing',
  ready: 'Ready',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function getReceiptStatusLabel(status?: string | null): string {
  if (!status) return 'New';
  return RECEIPT_STATUS_LABELS[status] ?? String(status);
}

/**
 * Resolves the WhatsApp destination digits for waiter receipts.
 * Prefers settings.waiter_whatsapp_phone, then settings.phone_1, then DEFAULT_WA_PHONE.
 */
export function resolveWaiterWhatsAppPhone(
  settings?: Pick<Settings, 'waiter_whatsapp_phone' | 'phone_1'> | null
): string {
  const waiterRaw = settings?.waiter_whatsapp_phone?.trim() ?? '';
  if (waiterRaw) {
    const waiterDigits = waiterRaw.replace(/[^0-9]/g, '');
    if (waiterDigits.length >= 10) {
      return normalizeWaPhone(waiterRaw);
    }
  }
  const phone1Raw = settings?.phone_1?.trim() ?? '';
  if (phone1Raw) {
    const phone1Digits = phone1Raw.replace(/[^0-9]/g, '');
    if (phone1Digits.length >= 10) {
      return normalizeWaPhone(phone1Raw);
    }
  }
  return DEFAULT_WA_PHONE;
}

export function detectOrderTypeLabel(order: Pick<Order, 'source' | 'note' | 'customer_address'>): string {
  const note = (order.note ?? '').trim();
  const addr = (order.customer_address ?? '').trim();

  if (/\[TAKEAWAY\]/i.test(note) || /^takeaway/i.test(addr)) {
    return 'Takeaway';
  }
  const tableMatch = addr.match(/^table:\s*(.+)$/i);
  if (tableMatch?.[1]) {
    return `Table ${tableMatch[1].trim()}`;
  }
  if (/\[DINE-IN TABLE\]/i.test(note)) {
    return 'Dine-in Table';
  }
  if (order.source === 'counter') {
    return 'Counter POS';
  }
  return 'Delivery';
}

const DEFAULT_PUBLIC_ORIGIN = 'https://cafe-qasim.uakashahassan.workers.dev';

function resolveOrigin(baseOrigin?: string): string {
  const origin =
    baseOrigin?.trim() ||
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : DEFAULT_PUBLIC_ORIGIN);
  return origin.replace(/\/+$/, '');
}

export function resolveOrderReceiptLink(
  order: Pick<Order, 'id' | 'order_no'>,
  baseOrigin?: string
): string | null {
  const orderId = typeof order.id === 'string' ? order.id.trim() : '';
  if (!orderId || orderId.startsWith('local-')) return null;
  return `${resolveOrigin(baseOrigin)}/admin/orders/${encodeURIComponent(orderId)}`;
}

export function resolveCustomerTrackLink(
  order: Pick<Order, 'order_no' | 'customer_phone'>,
  baseOrigin?: string
): string {
  const origin = resolveOrigin(baseOrigin);
  const params = new URLSearchParams();
  if (order.order_no > 0) {
    params.set('orderNo', String(order.order_no));
  }
  if (order.customer_phone?.trim()) {
    params.set('phone', order.customer_phone.trim());
  }
  const qs = params.toString();
  return qs ? `${origin}/track?${qs}` : `${origin}/track`;
}

export function buildWaiterReceiptText(
  order: Order,
  settings: Pick<Settings, 'cafe_name'>,
  baseOrigin?: string
): string {
  const orderType = detectOrderTypeLabel(order);
  const statusLabel = getReceiptStatusLabel(order.status);
  const lines: string[] = [
    `*${settings.cafe_name || 'Cafe Qasim'} — Order #${order.order_no}*`,
    `Status: ${statusLabel}`,
    `Type: ${orderType}`,
    `Time: ${formatPktDateTime(order.created_at)}`,
  ];

  if (order.customer_name?.trim()) {
    lines.push(`Customer: ${order.customer_name.trim()}`);
  }
  if (order.customer_phone?.trim()) {
    lines.push(`Phone: ${order.customer_phone.trim()}`);
  }
  if (order.customer_address?.trim() && order.source === 'online') {
    lines.push(`Address: ${order.customer_address.trim()}`);
  }

  lines.push('');
  lines.push('*Items:*');
  for (const it of order.items ?? []) {
    lines.push(`• ${it.name_snapshot} × ${it.quantity} = ${formatRs(it.line_total)}`);
  }

  lines.push('');
  lines.push(`Subtotal: ${formatRs(order.subtotal)}`);
  if (order.discount > 0) {
    lines.push(`Discount: -${formatRs(order.discount)}`);
  }
  if (order.delivery_fee > 0) {
    lines.push(`Delivery: ${formatRs(order.delivery_fee)}`);
  }
  lines.push(`*Total: ${formatRs(order.total)}*`);

  if (order.note?.trim()) {
    lines.push(`Note: ${order.note.trim()}`);
  }

  const receiptLink = resolveOrderReceiptLink(order, baseOrigin);
  if (receiptLink) {
    lines.push(`Receipt Link: ${receiptLink}`);
  }

  return lines.join('\n');
}

export function buildCustomerReceiptText(
  order: Order,
  settings: Pick<Settings, 'cafe_name'>,
  baseOrigin?: string
): string {
  const cafeName = settings.cafe_name?.trim() || 'Cafe Qasim';
  const name = order.customer_name?.trim() || '';
  const greeting = name ? `Assalam-o-Alaikum ${name}!` : 'Assalam-o-Alaikum!';
  const orderType = detectOrderTypeLabel(order);
  const statusLabel = getReceiptStatusLabel(order.status);

  const lines: string[] = [
    `${greeting} *${cafeName}* se aap ke *Order #${order.order_no}* ki receipt detail:`,
    `Status: ${statusLabel}`,
    `Order Type: ${orderType}`,
    `Time (PKT): ${formatPktDateTime(order.created_at)}`,
  ];

  if (order.customer_phone?.trim()) {
    lines.push(`Phone: ${order.customer_phone.trim()}`);
  }
  if (order.customer_address?.trim() && order.source === 'online') {
    lines.push(`Address: ${order.customer_address.trim()}`);
  }

  lines.push('');
  lines.push('*Items:*');
  for (const it of order.items ?? []) {
    lines.push(`• ${it.name_snapshot} × ${it.quantity} = ${formatRs(it.line_total)}`);
  }

  lines.push('');
  lines.push(`Subtotal: ${formatRs(order.subtotal)}`);
  if (order.discount > 0) {
    lines.push(`Discount / Loyalty: -${formatRs(order.discount)}`);
  }
  lines.push(
    `Delivery Fee: ${order.delivery_fee > 0 ? formatRs(order.delivery_fee) : 'Free (Rs 0)'}`
  );
  lines.push(`*Total: ${formatRs(order.total)}*`);
  lines.push(
    `Order / Receipt Link: ${resolveCustomerTrackLink(order, baseOrigin)}`
  );

  return lines.join('\n');
}

export function buildWaiterWhatsAppUrl(
  order: Order,
  settings: Pick<Settings, 'cafe_name' | 'waiter_whatsapp_phone' | 'phone_1'>,
  baseOrigin?: string
): string {
  const phone = resolveWaiterWhatsAppPhone(settings);
  const text = buildWaiterReceiptText(order, settings, baseOrigin);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function buildCustomerDirectReceiptWhatsAppUrl(
  order: Order,
  settings: Pick<Settings, 'cafe_name'>,
  baseOrigin?: string
): string | null {
  const digits = formatCustomerWaDigits(order.customer_phone);
  if (!digits) return null;
  const text = buildCustomerReceiptText(order, settings, baseOrigin);
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export interface ReceiptCanvasModel {
  title: string;
  subtitle: string;
  orderNoLine: string;
  orderTypeLabel: string;
  statusText: string;
  dateTimePkt: string;
  metaLines: string[];
  items: Array<{ name: string; qty: number; rateText: string; totalText: string }>;
  subtotalText: string;
  discountText: string | null;
  discountLabel: string;
  deliveryText: string;
  phoneLine: string;
  totalText: string;
  paymentText: string;
  footer: string;
}

export function buildReceiptCanvasModel(order: Order, settings: Settings): ReceiptCanvasModel {
  const orderTypeLabel = detectOrderTypeLabel(order);
  const statusText = getReceiptStatusLabel(order.status);
  const metaLines: string[] = [`Status: ${statusText}`];
  if (order.customer_name?.trim()) metaLines.push(`Customer: ${order.customer_name.trim()}`);
  if (order.customer_phone?.trim()) metaLines.push(`Phone: ${order.customer_phone.trim()}`);
  if (order.customer_address?.trim() && order.source === 'online') {
    metaLines.push(`Addr: ${order.customer_address.trim()}`);
  }
  if (order.note?.trim()) metaLines.push(`Note: ${order.note.trim()}`);

  const paymentText =
    order.payment_method && String(order.payment_method) !== 'cash'
      ? String(order.payment_method).toUpperCase()
      : order.payment_status === 'paid' || order.source === 'counter'
        ? 'Cash (Paid)'
        : 'Cash on Delivery (COD)';

  const subParts = [settings.address?.trim()].filter(Boolean);
  const phoneLine = [settings.phone_1?.trim(), settings.phone_2?.trim()].filter(Boolean).join(' • ');
  const totalAmount = Math.max(0, Number(order.subtotal || 0) + Number(order.delivery_fee || 0) - Number(order.discount || 0));

  return {
    title: (settings.cafe_name || 'Cafe Qasim').toUpperCase(),
    subtitle: subParts.join(' • ') || 'Sadiqabad — Official Order Receipt',
    phoneLine,
    orderNoLine: `ORDER #${order.order_no}`,
    orderTypeLabel,
    statusText,
    dateTimePkt: formatPktDateTime(order.created_at),
    metaLines,
    items: (order.items ?? []).map((it) => ({
      name: it.name_snapshot,
      qty: it.quantity,
      rateText: `${it.quantity} × ${formatRs(it.rate_snapshot)}`,
      totalText: formatRs(it.line_total),
    })),
    subtotalText: formatRs(order.subtotal),
    discountText: order.discount > 0 ? `-${formatRs(order.discount)}` : null,
    discountLabel: order.discount > 0 && /\[LOYALTY:/i.test(order.note ?? '') ? 'Loyalty Discount' : 'Discount',
    deliveryText: formatRs(order.delivery_fee || 0),
    totalText: formatRs(totalAmount),
    paymentText,
    footer: settings.receipt_footer?.trim() || 'Shukriya! Cafe Qasim',
  };
}

function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function renderReceiptPngBlob(order: Order, settings: Settings): Promise<Blob> {
  const model = buildReceiptCanvasModel(order, settings);
  const width = 620;
  const pixelScale = 2; // High-resolution 1240px crisp PNG
  const padX = 36;
  const innerW = width - padX * 2;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) throw new Error('Canvas unavailable in this browser.');

  // Measure dynamic logical height
  let estHeight = 270;
  mctx.font = '600 14px system-ui, -apple-system, sans-serif';
  estHeight += wrapCanvasText(mctx, model.subtitle, innerW).length * 20;

  mctx.font = '600 18px system-ui, -apple-system, sans-serif';
  for (const ml of model.metaLines) {
    estHeight += wrapCanvasText(mctx, ml, innerW).length * 25;
  }
  estHeight += 54;
  for (const it of model.items) {
    mctx.font = '700 20px system-ui, -apple-system, sans-serif';
    estHeight += wrapCanvasText(mctx, it.name, innerW - 140).length * 26 + 28;
  }
  estHeight += 230;
  if (model.phoneLine) estHeight += 20;
  if (model.discountText) estHeight += 28;
  estHeight += 96;

  const logicalH = Math.max(500, estHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width * pixelScale;
  canvas.height = logicalH * pixelScale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable.');

  ctx.scale(pixelScale, pixelScale);

  // Crisp thermal white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, logicalH);

  // Subtle top brand bar
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, width, 10);

  let y = 48;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1c1917';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(model.title, width / 2, y);
  y += 24;

  ctx.fillStyle = '#57534e';
  ctx.font = '600 14px system-ui, -apple-system, sans-serif';
  const subLines = wrapCanvasText(ctx, model.subtitle, innerW);
  for (const line of subLines) {
    ctx.fillText(line, width / 2, y);
    y += 19;
  }
  if (model.phoneLine) {
    ctx.font = '600 14px system-ui, -apple-system, sans-serif';
    ctx.fillText(model.phoneLine, width / 2, y);
    y += 20;
  }
  y += 6;

  const drawDashedLine = (yy: number) => {
    ctx.save();
    ctx.strokeStyle = '#78716c';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(padX, yy);
    ctx.lineTo(width - padX, yy);
    ctx.stroke();
    ctx.restore();
  };

  drawDashedLine(y);
  y += 36;

  // Order # + Type Pill
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1c1917';
  ctx.font = '900 28px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(model.orderNoLine, padX, y);

  ctx.font = '800 17px system-ui, -apple-system, sans-serif';
  const badgeW = Math.max(120, ctx.measureText(model.orderTypeLabel).width + 32);
  ctx.fillStyle = '#fff1e6';
  ctx.strokeStyle = '#ea580c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(width - padX - badgeW, y - 26, badgeW, 34, 17);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#9a3412';
  ctx.textAlign = 'center';
  ctx.fillText(model.orderTypeLabel, width - padX - badgeW / 2, y - 3);
  y += 28;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#57534e';
  ctx.font = '600 17px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Time (PKT): ${model.dateTimePkt}`, padX, y);
  y += 26;

  for (const ml of model.metaLines) {
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#292524';
    const wrapped = wrapCanvasText(ctx, ml, innerW);
    for (const line of wrapped) {
      ctx.fillText(line, padX, y);
      y += 24;
    }
  }

  y += 8;
  drawDashedLine(y);
  y += 30;

  // Column heading
  ctx.fillStyle = '#1c1917';
  ctx.font = '800 17px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ITEM & QTY', padX, y);
  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT', width - padX, y);
  y += 12;
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(padX, y, innerW, 2);
  y += 26;

  // Items
  for (const it of model.items) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1c1917';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    const nameLines = wrapCanvasText(ctx, it.name, innerW - 140);
    for (let i = 0; i < nameLines.length; i++) {
      ctx.fillText(nameLines[i], padX, y);
      if (i === 0) {
        ctx.textAlign = 'right';
        ctx.fillStyle = '#1c1917';
        ctx.font = '800 20px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText(it.totalText, width - padX, y);
        ctx.textAlign = 'left';
        ctx.font = '700 20px system-ui, -apple-system, sans-serif';
      }
      y += 25;
    }
    ctx.fillStyle = '#57534e';
    ctx.font = '600 16px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`  ${it.rateText}`, padX, y);
    y += 28;
  }

  drawDashedLine(y);
  y += 30;

  const drawSummaryRow = (label: string, val: string, bold = false, color = '#1c1917') => {
    ctx.textAlign = 'left';
    ctx.fillStyle = bold ? '#1c1917' : '#57534e';
    ctx.font = `${bold ? '900 26px' : '600 19px'} system-ui, -apple-system, sans-serif`;
    ctx.fillText(label, padX, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = color;
    ctx.font = `${bold ? '900 28px' : '700 19px'} ui-monospace, SFMono-Regular, monospace`;
    ctx.fillText(val, width - padX, y);
    y += bold ? 38 : 28;
  };

  drawSummaryRow('Subtotal', model.subtotalText);
  drawSummaryRow('Delivery Fee', model.deliveryText);
  if (model.discountText) drawSummaryRow(model.discountLabel, model.discountText, false, '#b91c1c');

  y += 10;
  ctx.fillStyle = '#fff1e6';
  ctx.fillRect(padX, y - 25, innerW, 52);
  drawSummaryRow('TOTAL', model.totalText, true, '#c2410c');
  drawSummaryRow('Payment', model.paymentText, false, '#292524');

  y += 10;
  drawDashedLine(y);
  y += 34;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#57534e';
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(model.footer, width / 2, y);

  // Trim exact canvas height if shorter than estimate (keep high-res 2x output)
  const finalLogicalH = Math.min(logicalH, y + 36);
  const out = document.createElement('canvas');
  out.width = width * pixelScale;
  out.height = finalLogicalH * pixelScale;
  const octx = out.getContext('2d');
  if (!octx) throw new Error('Canvas output context unavailable.');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, out.width, out.height);
  octx.drawImage(
    canvas,
    0,
    0,
    width * pixelScale,
    finalLogicalH * pixelScale,
    0,
    0,
    width * pixelScale,
    finalLogicalH * pixelScale
  );

  return new Promise<Blob>((resolve, reject) => {
    out.toBlob((blob) => {
      if (!blob) reject(new Error('PNG receipt banana fail ho gaya.'));
      else resolve(blob);
    }, 'image/png');
  });
}

export interface NavigatorShareLike {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
}

export type ReceiptShareOutcome =
  | { status: 'shared'; filename: string }
  | { status: 'cancelled'; filename: string }
  | { status: 'unsupported'; reason: string };

export interface ShareReceiptFileOptions {
  order: Order;
  settings: Settings;
  recipient: 'customer' | 'waiter';
  baseOrigin?: string;
  navigatorLike?: NavigatorShareLike | null;
  renderPngFn?: (order: Order, settings: Settings) => Promise<Blob>;
}

function isShareAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: unknown }).name;
  return typeof name === 'string' && (name === 'AbortError' || /abort|cancel/i.test(name));
}

export async function shareReceiptFileViaWebShare({
  order,
  settings,
  recipient,
  baseOrigin,
  navigatorLike,
  renderPngFn = renderReceiptPngBlob,
}: ShareReceiptFileOptions): Promise<ReceiptShareOutcome> {
  const nav: NavigatorShareLike | null =
    navigatorLike !== undefined
      ? navigatorLike
      : typeof navigator !== 'undefined'
        ? (navigator as unknown as NavigatorShareLike)
        : null;

  const directBtnLabel =
    recipient === 'waiter' ? 'Waiter WhatsApp' : 'Customer WhatsApp';

  if (!nav || typeof nav.share !== 'function' || typeof nav.canShare !== 'function') {
    return {
      status: 'unsupported',
      reason: `Yeh browser/device direct receipt file attach (Web Share) support nahi karta. Neeche wala "${directBtnLabel}" button use karein.`,
    };
  }

  const filename = `cafe-qasim-receipt-${order.order_no}.png`;
  const blob = await renderPngFn(order, settings);
  const file = new File([blob], filename, { type: 'image/png' });

  let canShareFiles = false;
  try {
    canShareFiles = nav.canShare({ files: [file] });
  } catch {
    canShareFiles = false;
  }

  if (!canShareFiles) {
    return {
      status: 'unsupported',
      reason: `Is device/browser par WhatsApp image file share support nahi hai. Neeche wala "${directBtnLabel}" button use karein.`,
    };
  }

  const text =
    recipient === 'waiter'
      ? buildWaiterReceiptText(order, settings, baseOrigin)
      : buildCustomerReceiptText(order, settings, baseOrigin);

  try {
    await nav.share({
      title: `${settings.cafe_name || 'Cafe Qasim'} — Order #${order.order_no} Receipt`,
      text,
      files: [file],
    });
    return { status: 'shared', filename };
  } catch (err) {
    if (isShareAbortError(err)) {
      return { status: 'cancelled', filename };
    }
    return {
      status: 'unsupported',
      reason: `File share sheet is browser par mukammal nahi ho saki. "${directBtnLabel}" button use karein.`,
    };
  }
}

export interface DirectWaiterWhatsAppResult {
  method: 'wa_me';
  phone: string;
  whatsappUrl: string;
}

export function openWaiterWhatsAppDirect(
  order: Order,
  settings: Pick<Settings, 'cafe_name' | 'waiter_whatsapp_phone' | 'phone_1'>
): DirectWaiterWhatsAppResult {
  const phone = resolveWaiterWhatsAppPhone(settings);
  const whatsappUrl = buildWaiterWhatsAppUrl(order, settings);

  const waLink = document.createElement('a');
  waLink.href = whatsappUrl;
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  waLink.style.display = 'none';
  document.body.appendChild(waLink);
  waLink.click();
  document.body.removeChild(waLink);

  return { method: 'wa_me', phone, whatsappUrl };
}
