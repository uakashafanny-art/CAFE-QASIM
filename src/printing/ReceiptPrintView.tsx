import { formatPktDateTime, formatRs } from '../lib/format';
import type { Order, Settings } from '../types/db';

interface ReceiptPrintViewProps {
  order: Order;
  settings: Settings;
}

export function ReceiptPrintView({ order, settings }: ReceiptPrintViewProps) {
  const is58 = settings.paper_width_mm === 58;

  return (
    <div
      id="thermal-receipt-print"
      className={`mx-auto bg-white text-black font-mono text-xs leading-relaxed p-4 rounded-lg shadow-lg ${
        is58 ? 'max-w-[260px]' : 'max-w-[330px]'
      }`}
    >
      <div className="text-center border-b-2 border-dashed border-black pb-2 mb-2">
        <div className="text-lg font-extrabold tracking-wide uppercase">{settings.cafe_name}</div>
        <div className="text-[11px]">{settings.address}</div>
        <div className="text-[11px]">
          {settings.phone_1}
          {settings.phone_2 ? ` • ${settings.phone_2}` : ''}
        </div>
      </div>

      <div className="space-y-0.5 text-[11px] border-b border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between font-bold">
          <span>Bill No: #{order.order_no}</span>
          <span className="uppercase">{order.source}</span>
        </div>
        <div>Date: {formatPktDateTime(order.created_at)}</div>
        {order.created_by_name && <div>Staff: {order.created_by_name}</div>}
        {order.source === 'online' && (
          <>
            {order.customer_name && <div>Customer: {order.customer_name}</div>}
            {order.customer_phone && <div>Phone: {order.customer_phone}</div>}
            {order.customer_address && <div>Addr: {order.customer_address}</div>}
          </>
        )}
        {order.note && <div>Note: {order.note}</div>}
      </div>

      <div className="border-b border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between font-bold border-b border-black pb-1 mb-1 text-[11px]">
          <span>Item</span>
          <span>Amount</span>
        </div>
        <div className="space-y-1.5">
          {(order.items ?? []).map((it) => (
            <div key={it.id} className="text-[11px]">
              <div className="font-semibold">{it.name_snapshot}</div>
              <div className="flex justify-between tabular-nums">
                <span className="pl-2">
                  {it.quantity} × {formatRs(it.rate_snapshot)}
                </span>
                <span>{formatRs(it.line_total)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-1 text-[11px] border-b-2 border-dashed border-black pb-2 mb-2 tabular-nums">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatRs(order.subtotal)}</span>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between">
            <span>Discount</span>
            <span>-{formatRs(order.discount)}</span>
          </div>
        )}
        {order.delivery_fee > 0 && (
          <div className="flex justify-between">
            <span>Delivery</span>
            <span>{formatRs(order.delivery_fee)}</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-extrabold pt-1 border-t border-black">
          <span>TOTAL</span>
          <span>{formatRs(order.total)}</span>
        </div>
        {order.amount_received !== null && order.amount_received !== undefined && (
          <>
            <div className="flex justify-between">
              <span>Cash Received</span>
              <span>{formatRs(order.amount_received)}</span>
            </div>
            <div className="flex justify-between">
              <span>Change</span>
              <span>{formatRs(order.change_given ?? 0)}</span>
            </div>
          </>
        )}
        <div className="flex justify-between">
          <span>Payment</span>
          <span>{order.source === 'online' ? 'Cash on Delivery' : 'Cash (Paid)'}</span>
        </div>
      </div>

      <div className="text-center text-[11px] pt-1">
        {settings.receipt_footer || 'Shukriya! Phir tashreef layein'}
      </div>
    </div>
  );
}
