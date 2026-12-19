import { DEFAULT_WA_PHONE, normalizeWaPhone } from './customerHelpers';
import { formatPktDateTime, formatRs } from './format';
import type { Order, Settings } from '../types/db';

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

export function buildWaiterReceiptText(
  order: Order,
  settings: Pick<Settings, 'cafe_name'>
): string {
  const orderType = detectOrderTypeLabel(order);
  const lines: string[] = [
    `*${settings.cafe_name || 'Cafe Qasim'} — Order #${order.order_no}*`,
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

  return lines.join('\n');
}

export function buildWaiterWhatsAppUrl(
  order: Order,
  settings: Pick<Settings, 'cafe_name' | 'waiter_whatsapp_phone' | 'phone_1'>
): string {
  const phone = resolveWaiterWhatsAppPhone(settings);
  const text = buildWaiterReceiptText(order, settings);
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export interface ReceiptCanvasModel {
  title: string;
  orderNoLine: string;
  orderTypeLabel: string;
  dateTimePkt: string;
  metaLines: string[];
  items: Array<{ name: string; qty: number; rateText: string; totalText: string }>;
  subtotalText: string;
  discountText: string | null;
  deliveryText: string | null;
  totalText: string;
  paymentText: string;
  footer: string;
}

export function buildReceiptCanvasModel(order: Order, settings: Settings): ReceiptCanvasModel {
  const orderTypeLabel = detectOrderTypeLabel(order);
  const metaLines: string[] = [];
  if (order.customer_name?.trim()) metaLines.push(`Customer: ${order.customer_name.trim()}`);
  if (order.customer_phone?.trim()) metaLines.push(`Phone: ${order.customer_phone.trim()}`);
  if (order.customer_address?.trim() && order.source === 'online') {
    metaLines.push(`Addr: ${order.customer_address.trim()}`);
  }
  if (order.note?.trim()) metaLines.push(`Note: ${order.note.trim()}`);

  const paymentText =
    order.source === 'online' ? 'Cash on Delivery (COD)' : 'Cash (Paid)';

  return {
    title: (settings.cafe_name || 'Cafe Qasim').toUpperCase(),
    orderNoLine: `ORDER #${order.order_no}`,
    orderTypeLabel,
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
    deliveryText: order.delivery_fee > 0 ? formatRs(order.delivery_fee) : null,
    totalText: formatRs(order.total),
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
  const padX = 36;
  const innerW = width - padX * 2;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) throw new Error('Canvas unavailable in this browser.');

  // Measure dynamic height
  let estHeight = 250; // header + badge + spacing
  mctx.font = '600 18px system-ui, -apple-system, sans-serif';
  for (const ml of model.metaLines) {
    estHeight += wrapCanvasText(mctx, ml, innerW).length * 25;
  }
  estHeight += 54; // items heading
  for (const it of model.items) {
    mctx.font = '700 20px system-ui, -apple-system, sans-serif';
    estHeight += wrapCanvasText(mctx, `${it.name} (×${it.qty})`, innerW - 140).length * 26 + 26;
  }
  estHeight += 150; // totals
  if (model.discountText) estHeight += 28;
  if (model.deliveryText) estHeight += 28;
  estHeight += 90; // footer

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.max(480, estHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable.');

  // Crisp thermal white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top brand bar
  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, width, 10);

  let y = 50;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1c1917';
  ctx.font = '900 32px system-ui, -apple-system, sans-serif';
  ctx.fillText(model.title, width / 2, y);
  y += 26;

  ctx.fillStyle = '#57534e';
  ctx.font = '600 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('WAITER / ORDER RECEIPT', width / 2, y);
  y += 22;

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

  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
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
  ctx.fillText(model.dateTimePkt, padX, y);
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
  if (model.discountText) drawSummaryRow('Discount / Loyalty', model.discountText, false, '#b91c1c');
  if (model.deliveryText) drawSummaryRow('Delivery Fee', model.deliveryText);

  y += 4;
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(padX, y - 16, innerW, 2);
  drawSummaryRow('TOTAL', model.totalText, true, '#c2410c');
  drawSummaryRow('Payment', model.paymentText, false, '#292524');

  y += 10;
  drawDashedLine(y);
  y += 34;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#57534e';
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(model.footer, width / 2, y);

  // Trim exact canvas height if shorter than estimate
  const finalH = Math.min(canvas.height, y + 36);
  const out = document.createElement('canvas');
  out.width = width;
  out.height = finalH;
  const octx = out.getContext('2d');
  if (!octx) throw new Error('Canvas output context unavailable.');
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, width, finalH);
  octx.drawImage(canvas, 0, 0);

  return new Promise<Blob>((resolve, reject) => {
    out.toBlob((blob) => {
      if (!blob) reject(new Error('PNG receipt banana fail ho gaya.'));
      else resolve(blob);
    }, 'image/png');
  });
}

export interface ShareWaiterReceiptResult {
  method: 'share' | 'download_wa' | 'cancelled';
  phone: string;
  filename: string;
  whatsappUrl: string;
}

export async function shareReceiptWithWaiter(
  order: Order,
  settings: Settings
): Promise<ShareWaiterReceiptResult> {
  const filename = `cafe-qasim-receipt-${order.order_no}.png`;
  const phone = resolveWaiterWhatsAppPhone(settings);
  const text = buildWaiterReceiptText(order, settings);
  const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

  const blob = await renderReceiptPngBlob(order, settings);
  const file = new File([blob], filename, { type: 'image/png' });

  // Try Web Share API with PNG file first (best on mobile WhatsApp)
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean;
  };
  if (typeof nav.share === 'function' && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({
        title: `Cafe Qasim Receipt #${order.order_no}`,
        text,
        files: [file],
      });
      return { method: 'share', phone, filename, whatsappUrl };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return { method: 'cancelled', phone, filename, whatsappUrl };
      }
      // Fall through to download + wa.me fallback
    }
  }

  // Fallback: trigger PNG download and open WhatsApp chat via anchor link (avoids window.open blockers)
  const objectUrl = URL.createObjectURL(blob);
  const dlLink = document.createElement('a');
  dlLink.href = objectUrl;
  dlLink.download = filename;
  dlLink.style.display = 'none';
  document.body.appendChild(dlLink);
  dlLink.click();
  document.body.removeChild(dlLink);
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);

  const waLink = document.createElement('a');
  waLink.href = whatsappUrl;
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  waLink.style.display = 'none';
  document.body.appendChild(waLink);
  waLink.click();
  document.body.removeChild(waLink);

  return { method: 'download_wa', phone, filename, whatsappUrl };
}
