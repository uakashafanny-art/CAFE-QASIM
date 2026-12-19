import { formatPktDateTime, formatRs } from '../lib/format';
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

  b.init()
    .align('center')
    .bold(true)
    .textSize('doubleBoth')
    .line(isKitchen ? 'KITCHEN ORDER (KOT)' : settings.cafe_name.toUpperCase())
    .textSize('normal')
    .bold(false);

  if (!isKitchen) {
    b.line(settings.address).line(
      `Tel: ${settings.phone_1}${settings.phone_2 ? ' / ' + settings.phone_2 : ''}`
    );
  } else {
    b.line(settings.cafe_name.toUpperCase());
  }

  b.hr(width, '=')
    .align('left')
    .twoCol(`Bill No: #${order.order_no}`, order.source === 'counter' ? 'COUNTER' : 'ONLINE', width)
    .line(`Date: ${formatPktDateTime(order.created_at)}`);

  if (!isKitchen && order.created_by_name) {
    b.line(`Staff: ${order.created_by_name}`);
  }
  if (order.source === 'online') {
    if (order.customer_name) b.line(`Customer: ${order.customer_name}`);
    if (!isKitchen && order.customer_phone) b.line(`Phone: ${order.customer_phone}`);
    if (!isKitchen && order.customer_address) b.line(`Addr: ${order.customer_address}`);
  }
  if (order.note) {
    b.bold(isKitchen).line(`Note: ${order.note}`).bold(false);
  }

  b.hr(width, '-');
  if (isKitchen) {
    b.bold(true).twoCol('Item', 'Qty', width).bold(false);
    b.hr(width, '-');
    for (const item of order.items ?? []) {
      b.bold(true).twoCol(item.name_snapshot, `x${item.quantity}`, width).bold(false);
    }
    b.hr(width, '=')
      .align('center')
      .bold(true)
      .line('FOR KITCHEN PREP')
      .bold(false)
      .feed(4)
      .cut();
    return b.build();
  }

  b.bold(true).twoCol('Item (Qty x Rate)', 'Amount', width).bold(false);
  b.hr(width, '-');

  for (const item of order.items ?? []) {
    b.line(item.name_snapshot);
    b.twoCol(
      `  ${item.quantity} x ${formatRs(item.rate_snapshot)}`,
      formatRs(item.line_total),
      width
    );
  }

  b.hr(width, '-');
  b.twoCol('Subtotal', formatRs(order.subtotal), width);
  if (order.discount > 0) {
    b.twoCol('Discount', `-${formatRs(order.discount)}`, width);
  }
  if (order.delivery_fee > 0) {
    b.twoCol('Delivery', formatRs(order.delivery_fee), width);
  }

  b.hr(width, '=');
  b.bold(true)
    .textSize('doubleHeight')
    .twoCol('TOTAL', formatRs(order.total), width)
    .textSize('normal')
    .bold(false);

  if (order.amount_received !== null && order.amount_received !== undefined) {
    b.twoCol('Cash Received', formatRs(order.amount_received), width);
    b.twoCol('Change', formatRs(order.change_given ?? 0), width);
  }

  b.twoCol('Payment', order.source === 'online' ? 'Cash on Delivery' : 'Cash (Paid)', width);
  b.hr(width, '-')
    .align('center')
    .line(settings.receipt_footer || 'Shukriya! Phir tashreef layein')
    .feed(4)
    .cut();

  return b.build();
}

export function buildTestReceiptBytes(settings: Settings): Uint8Array {
  const width = settings.paper_width_mm === 58 ? 32 : 48;
  const b = new EscPosBuilder();

  b.init()
    .align('center')
    .bold(true)
    .textSize('doubleBoth')
    .line(settings.cafe_name.toUpperCase())
    .textSize('normal')
    .bold(false)
    .line('PRINTER TEST RECEIPT')
    .line(settings.address)
    .hr(width, '=')
    .align('left')
    .twoCol('Paper Width', `${settings.paper_width_mm}mm (${width} chars)`, width)
    .line(`Time: ${formatPktDateTime(new Date().toISOString())}`)
    .hr(width, '-')
    .twoCol('Chicken Karahi Half', formatRs(750), width)
    .twoCol('Special Chai x 2', formatRs(160), width)
    .hr(width, '=')
    .bold(true)
    .twoCol('SAMPLE TOTAL', formatRs(910), width)
    .bold(false)
    .hr(width, '-')
    .align('center')
    .line('Printer sahi chal raha hai!')
    .feed(4)
    .cut();

  return b.build();
}
