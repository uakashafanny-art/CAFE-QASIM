import { formatPktDateTime, formatRs } from '../lib/format';
import type { Order, Settings } from '../types/db';
import { EscPosBuilder } from './escpos';

export function buildOrderReceiptBytes(order: Order, settings: Settings): Uint8Array {
  const width = settings.paper_width_mm === 58 ? 32 : 48;
  const b = new EscPosBuilder();

  b.init()
    .align('center')
    .bold(true)
    .textSize('doubleBoth')
    .line(settings.cafe_name.toUpperCase())
    .textSize('normal')
    .bold(false)
    .line(settings.address)
    .line(`Tel: ${settings.phone_1}${settings.phone_2 ? ' / ' + settings.phone_2 : ''}`)
    .hr(width, '=')
    .align('left')
    .twoCol(`Bill No: #${order.order_no}`, order.source === 'counter' ? 'COUNTER' : 'ONLINE', width)
    .line(`Date: ${formatPktDateTime(order.created_at)}`);

  if (order.created_by_name) {
    b.line(`Staff: ${order.created_by_name}`);
  }
  if (order.source === 'online') {
    if (order.customer_name) b.line(`Customer: ${order.customer_name}`);
    if (order.customer_phone) b.line(`Phone: ${order.customer_phone}`);
    if (order.customer_address) b.line(`Addr: ${order.customer_address}`);
  }
  if (order.note) {
    b.line(`Note: ${order.note}`);
  }

  b.hr(width, '-');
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
