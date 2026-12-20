import { formatPktDateTime, formatRs } from '../lib/format';
import { buildReceiptCanvasModel, detectOrderTypeLabel } from '../lib/waiterReceipt';
import type { Order, Settings } from '../types/db';
import { EscPosBuilder } from './escpos';

export function buildOrderReceiptBytes(
  order: Order,
  settings: Settings,
  copyType: 'customer' | 'kitchen' = 'customer'
): Uint8Array {
  const width = settings.paper_width_mm === 58 ? 32 : 48;
  const isKitchen = copyType === 'kitchen';
  const b = new EscPosBuilder();
  const model = buildReceiptCanvasModel(order, settings);
  const orderType = detectOrderTypeLabel(order);
  const paymentLabel =
    order.payment_method && String(order.payment_method) !== 'cash'
      ? String(order.payment_method).toUpperCase()
      : order.source === 'online' ? 'Cash on Delivery' : 'Cash (Paid)';

  b.init().align('center').bold(true).line('================================')
    .textSize('doubleBoth').line(model.title).textSize('normal').bold(false);
  if (!isKitchen) {
    b.line(model.subtitle);
    if (model.phoneLine) b.line(model.phoneLine);
    b.hr(width, '-');
    b.align('left').bold(true).twoCol(model.orderNoLine, orderType.toUpperCase(), width).bold(false);
    b.line(`Time: ${model.dateTimePkt}`).line(`Status: ${model.statusText}`);
    if (order.customer_name) b.line(`Customer: ${order.customer_name}`);
    if (order.customer_phone) b.line(`Phone: ${order.customer_phone}`);
    if (order.customer_address) b.line(`Address: ${order.customer_address}`);
    if (order.note) b.line(`Note: ${order.note}`);
    if (order.created_by_name) b.line(`Staff: ${order.created_by_name}`);
  } else {
    b.line('KITCHEN COPY (KOT)').line(`Order #${order.order_no}`).line(`Time: ${formatPktDateTime(order.created_at)}`);
    if (order.note) b.line(`Note: ${order.note}`);
  }

  b.hr(width, '-').bold(true).twoCol('ITEM / QTY x RATE', isKitchen ? 'QTY' : 'AMOUNT', width).bold(false).hr(width, '-');
  for (const item of order.items ?? []) {
    b.line(item.name_snapshot);
    if (isKitchen) {
      b.bold(true).twoCol('Quantity', `x${item.quantity}`, width).bold(false);
    } else {
      b.twoCol(`${item.quantity} x ${formatRs(item.rate_snapshot)}`, formatRs(item.line_total), width);
    }
  }

  if (isKitchen) {
    b.hr(width, '-').bold(true).align('center').line('FOR KITCHEN PREP').bold(false).feed(4).cut();
    return b.build();
  }

  b.hr(width, '-');
  b.twoCol('Subtotal', model.subtotalText, width);
  b.twoCol('Delivery Fee', model.deliveryText, width);
  if (model.discountText) b.twoCol(model.discountLabel, model.discountText, width);

  // Keep the total visually isolated: no rule is drawn through or immediately above its text.
  b.feed(1).align('center').bold(true).textSize('doubleHeight').line('TOTAL').line(model.totalText).textSize('normal').bold(false).align('left').feed(1);

  if (order.amount_received !== null && order.amount_received !== undefined) {
    b.twoCol('Cash Received', formatRs(order.amount_received), width);
    b.twoCol('Change', formatRs(order.change_given ?? 0), width);
  }
  b.twoCol('Payment', paymentLabel, width);
  b.twoCol('Order Type', orderType, width);
  b.hr(width, '-').align('center').line(model.footer).feed(4).cut();
  return b.build();
}

export function buildTestReceiptBytes(settings: Settings): Uint8Array {
  const width = settings.paper_width_mm === 58 ? 32 : 48;
  const b = new EscPosBuilder();
  b.init().align('center').bold(true).textSize('doubleBoth').line(settings.cafe_name.toUpperCase())
    .textSize('normal').bold(false).line('PRINTER TEST RECEIPT').line(settings.address)
    .hr(width, '=').align('left').twoCol('Paper Width', `${settings.paper_width_mm}mm (${width} chars)`, width)
    .line(`Time: ${formatPktDateTime(new Date().toISOString())}`).hr(width, '-')
    .twoCol('Chicken Karahi Half', formatRs(750), width).twoCol('Special Chai x 2', formatRs(160), width)
    .hr(width, '=').bold(true).twoCol('SAMPLE TOTAL', formatRs(910), width).bold(false)
    .hr(width, '-').align('center').line('Printer sahi chal raha hai!').feed(4).cut();
  return b.build();
}
