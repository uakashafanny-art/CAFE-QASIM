import { formatRs } from '../lib/format';
import { buildReceiptCanvasModel, detectOrderTypeLabel } from '../lib/waiterReceipt';
import type { Order, Settings } from '../types/db';

interface ReceiptPrintViewProps {
  order: Order;
  settings: Settings;
  copyType?: 'customer' | 'kitchen';
}

export function ReceiptPrintView({ order, settings, copyType = 'customer' }: ReceiptPrintViewProps) {
  const is58 = settings.paper_width_mm === 58;
  const isKitchen = copyType === 'kitchen';
  const model = buildReceiptCanvasModel(order, settings);
  const orderTypeLabel = detectOrderTypeLabel(order);
  const paymentLabel =
    order.payment_method && String(order.payment_method) !== 'cash'
      ? String(order.payment_method).toUpperCase()
      : order.source === 'online'
        ? 'Cash on Delivery'
        : 'Cash (Paid)';

  return (
    <div
      id="thermal-receipt-print"
      data-paper-width={is58 ? '58' : '80'}
      className={`mx-auto bg-white text-black font-sans text-xs leading-relaxed p-4 rounded-lg shadow-lg overflow-hidden ${is58 ? 'max-w-[260px]' : 'max-w-[330px]'}`}
    >
      <div className="h-2 -mx-4 -mt-4 mb-3 bg-orange-600" />
      <header className="text-center pb-3">
        <div className="text-2xl font-black tracking-wide uppercase">{model.title}</div>
        <div className="text-[11px] font-semibold text-stone-600 mt-1">{model.subtitle}</div>
        {model.phoneLine && <div className="text-[11px] font-bold text-stone-700">{model.phoneLine}</div>}
        {isKitchen && <div className="font-extrabold mt-1">KITCHEN COPY (KOT)</div>}
      </header>

      {!isKitchen && (
        <>
          <div className="flex items-center justify-between gap-2 py-2 border-y border-dashed border-stone-400">
            <span className="font-black text-base">{model.orderNoLine}</span>
            <span className="rounded-full bg-orange-100 text-orange-800 border border-orange-400 px-2 py-1 text-[10px] font-black uppercase whitespace-nowrap">{orderTypeLabel}</span>
          </div>
          <section className="py-2 space-y-1 text-[11px] border-b border-dashed border-stone-400">
            <div><b>Time:</b> {model.dateTimePkt}</div>
            <div><b>Status:</b> {model.statusText}</div>
            {order.customer_name && <div className="break-words"><b>Customer:</b> {order.customer_name}</div>}
            {order.customer_phone && <div><b>Phone:</b> {order.customer_phone}</div>}
            {order.customer_address && <div className="break-words"><b>Address:</b> {order.customer_address}</div>}
            {order.note && <div className="break-words"><b>Note:</b> {order.note}</div>}
            {order.created_by_name && <div><b>Staff:</b> {order.created_by_name}</div>}
          </section>
        </>
      )}

      <section className="py-2 border-b border-dashed border-stone-400">
        <div className="flex justify-between font-black text-[11px] pb-1 border-b border-stone-300 mb-2">
          <span>ITEM / QTY × RATE</span><span>{isKitchen ? 'QTY' : 'AMOUNT'}</span>
        </div>
        <div className="space-y-2">
          {(order.items ?? []).map((it) => (
            <div key={it.id} className="text-[11px]">
              <div className="flex justify-between gap-2 font-bold">
                <span className="break-words">{it.name_snapshot}</span>
                {isKitchen ? <span>× {it.quantity}</span> : <span>{formatRs(it.line_total)}</span>}
              </div>
              {!isKitchen && <div className="text-stone-600 pl-1">{it.quantity} × {formatRs(it.rate_snapshot)}</div>}
            </div>
          ))}
        </div>
      </section>

      {!isKitchen ? (
        <section className="pt-2 space-y-1.5 text-[11px] tabular-nums">
          <div className="flex justify-between"><span>Subtotal</span><b>{model.subtotalText}</b></div>
          <div className="flex justify-between"><span>Delivery Fee</span><b>{model.deliveryText}</b></div>
          {model.discountText && <div className="flex justify-between text-red-700"><span>{model.discountLabel}</span><b>{model.discountText}</b></div>}
          <div className="bg-orange-50 rounded-lg px-3 py-3 mt-3 mb-2 flex justify-between items-center gap-2 text-orange-900">
            <span className="text-base font-black">TOTAL</span>
            <span className="text-xl font-black whitespace-nowrap">{model.totalText}</span>
          </div>
          {order.amount_received !== null && order.amount_received !== undefined && (
            <>
              <div className="flex justify-between"><span>Cash Received</span><b>{formatRs(order.amount_received)}</b></div>
              <div className="flex justify-between"><span>Change</span><b>{formatRs(order.change_given ?? 0)}</b></div>
            </>
          )}
          <div className="flex justify-between pt-1"><span>Payment</span><b>{paymentLabel}</b></div>
          <div className="flex justify-between"><span>Order Type</span><b>{orderTypeLabel}</b></div>
        </section>
      ) : (
        <div className="text-center text-[11px] font-bold py-2">Total Items: {(order.items ?? []).reduce((s, it) => s + (it.quantity || 0), 0)}</div>
      )}

      <footer className="text-center text-[11px] pt-3 mt-2 border-t border-dashed border-stone-300">
        <div className="font-bold">{isKitchen ? 'Kitchen Copy — Order Tayyar Karein' : model.footer}</div>
        {!isKitchen && order.customer_phone && <div className="text-[10px] text-stone-500 mt-1">Apne mobile number se Loyalty Points jama &amp; redeem karein!</div>}
      </footer>
    </div>
  );
}
