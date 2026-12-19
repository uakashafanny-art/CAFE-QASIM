import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, FlaskConical, MessageCircle, Phone, Printer, RotateCcw, XCircle } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ReceiptModal } from '../../components/pos/ReceiptModal';
import { ConfirmDialog, ErrorState, StatusBadge } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { usePrinter } from '../../context/PrinterContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { getNextOnlineStatus } from '../../lib/calculations';
import {
  buildCustomerCustomWhatsAppUrl,
  buildCustomerOrderWhatsAppUrl,
  formatCustomerWaDigits,
} from '../../lib/customerPhoneWa';
import { formatPktDateTime, formatRs } from '../../lib/format';
import { isTestOrder } from '../../lib/testOrder';
import { buildWaiterWhatsAppUrl } from '../../lib/waiterReceipt';
import { ordersService } from '../../services/ordersService';
import type { OrderStatus } from '../../types/db';

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { printOrder } = usePrinter();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;
  const queryClient = useQueryClient();

  const [receiptOpen, setReceiptOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const { data: order, isLoading, error, refetch } = useQuery({
    queryKey: ['order-detail', id],
    queryFn: () => ordersService.getById(id!),
    enabled: Boolean(id),
    refetchInterval: 20000,
  });

  const isCompletedOrDelivered = order?.status === 'completed' || order?.status === 'delivered';
  const isVoided =
    order?.status === 'cancelled' &&
    Boolean(order.cancel_reason?.startsWith('[VOID/REFUND]'));

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] }),
      queryClient.invalidateQueries({ queryKey: ['orders'] }),
      queryClient.invalidateQueries({ queryKey: ['dashboard-today'] }),
      queryClient.invalidateQueries({ queryKey: ['reports'] }),
    ]);
  };

  const statusMutation = useMutation({
    mutationFn: (nextStatus: OrderStatus) =>
      ordersService.updateStatus(
        order!.id,
        nextStatus,
        undefined,
        user ? { id: user.id, full_name: user.full_name } : undefined
      ),
    onSuccess: async () => {
      await refreshAll();
      showToast('Status update ho gaya', 'success');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Status update fail ho gaya', 'error');
    },
  });

  const cancelOrVoidMutation = useMutation({
    mutationFn: async () => {
      const staff = user ? { id: user.id, full_name: user.full_name } : undefined;
      if (isCompletedOrDelivered) {
        await ordersService.voidOrder(order!.id, cancelReason, staff);
      } else {
        await ordersService.cancelOrder(order!.id, cancelReason, staff);
      }
    },
    onSuccess: async () => {
      setCancelOpen(false);
      setCancelReason('');
      await refreshAll();
      showToast(
        isCompletedOrDelivered ? 'Bill void/refund ho gaya aur reports update ho gayin' : 'Order cancel ho gaya',
        'info'
      );
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Action fail ho gaya', 'error');
    },
  });

  const testToggleMutation = useMutation({
    mutationFn: (markAsTest: boolean) => ordersService.setTestFlag(order!.id, markAsTest),
    onSuccess: async (_updated, markAsTest) => {
      await refreshAll();
      showToast(
        markAsTest
          ? 'Order TEST mark ho gaya — sales reports se nikal diya gaya.'
          : 'Order wapas ASAL order mark ho gaya.',
        'success'
      );
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Test status update fail ho gaya', 'error');
    },
  });

  const handlePrint = async () => {
    if (!order) return;
    const res = await printOrder(order, settings);
    if (res.method === 'bluetooth') {
      showToast(`Bill #${order.order_no} print ho gaya`, 'success');
    } else {
      setReceiptOpen(true);
    }
  };

  const nextStatus = order && order.source === 'online' ? getNextOnlineStatus(order.status) : null;
  const waiterWaUrl = order ? buildWaiterWhatsAppUrl(order, settings) : null;
  const customerWaDirectUrl = order
    ? buildCustomerOrderWhatsAppUrl({
        phone: order.customer_phone,
        customerName: order.customer_name,
        orderNo: order.order_no,
        total: order.total,
        status: order.status,
        cafeName: settings.cafe_name,
      })
    : null;
  const hasValidCustomerPhone = Boolean(order && formatCustomerWaDigits(order.customer_phone));

  const waMessages =
    order && hasValidCustomerPhone && order.customer_phone
      ? [
          {
            label: 'Confirm',
            text: `Assalamualaikum ${order.customer_name ?? ''}! ${settings.cafe_name} se aap ka Order #${order.order_no} (${formatRs(order.total)}) confirm ho gaya hai.`,
          },
          {
            label: 'Preparing',
            text: `Aap ka Order #${order.order_no} kitchen mein tayyar ho raha hai — ${settings.cafe_name}.`,
          },
          {
            label: 'Dispatched',
            text: `Aap ka Order #${order.order_no} rider ke saath nikal chuka hai! Total COD: ${formatRs(order.total)}.`,
          },
          {
            label: 'Delivered',
            text: `Shukriya ${order.customer_name ?? ''}! Order #${order.order_no} deliver ho gaya hai. Phir tashreef layein — ${settings.cafe_name}.`,
          },
        ]
      : [];

  return (
    <AdminLayout title={order ? `Order #${order.order_no}` : 'Order Detail'}>
      <div className="space-y-4">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)]"
        >
          <ArrowLeft className="w-4 h-4" />
          Orders List Par Wapas
        </Link>

        {isLoading ? (
          <div className="h-64 bg-[var(--skeleton-bg)] rounded-2xl animate-pulse" />
        ) : error ? (
          <ErrorState
            message={error instanceof Error ? error.message : 'Order load nahi hua.'}
            onRetry={() => refetch()}
          />
        ) : !order ? (
          <ErrorState message="Order nahi mila." />
        ) : (
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-2xl font-black text-[var(--text)] font-mono-num">
                        #{order.order_no}
                      </h2>
                      <StatusBadge status={order.status} />
                      {isTestOrder(order) && (
                        <span className="text-[11px] font-black uppercase bg-[var(--warning-soft)] text-[var(--warning-text)] border border-[var(--warning-border)] px-2.5 py-0.5 rounded-full">
                          TEST ORDER
                        </span>
                      )}
                      {isVoided && (
                        <span className="text-[11px] font-black uppercase bg-[var(--danger-soft)] text-[var(--danger-text)] border border-[var(--danger-border)] px-2.5 py-0.5 rounded-full">
                          Void / Refund
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      {order.source === 'counter' ? 'Counter POS' : 'Online COD'} ·{' '}
                      {formatPktDateTime(order.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {nextStatus && (
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate(nextStatus)}
                        className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs px-4 py-2.5 rounded-full cursor-pointer disabled:opacity-50"
                      >
                        <span>Next: {nextStatus.replace(/_/g, ' ')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handlePrint}
                      data-testid="admin-order-receipt-print-btn"
                      className="min-h-[44px] inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer hover:opacity-90"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Receipt Print Karein</span>
                    </button>

                    {waiterWaUrl && (
                      <a
                        href={waiterWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => showToast('Waiter WhatsApp chat direct khul rahi hai.', 'success')}
                        data-testid="admin-order-waiter-wa-btn"
                        className="min-h-[44px] inline-flex items-center gap-1.5 bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer hover:opacity-90"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Waiter ko WhatsApp par Receipt Bhejein</span>
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={testToggleMutation.isPending}
                      onClick={() => testToggleMutation.mutate(!isTestOrder(order))}
                      className={`min-h-[44px] inline-flex items-center gap-1.5 border font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer hover:opacity-90 disabled:opacity-50 ${
                        isTestOrder(order)
                          ? 'bg-[var(--success-soft)] border-[var(--success-border)] text-[var(--success-text)]'
                          : 'bg-[var(--warning-soft)] border-[var(--warning-border)] text-[var(--warning-text)]'
                      }`}
                    >
                      <FlaskConical className="w-4 h-4" />
                      <span>{isTestOrder(order) ? 'Asal Mark Karein' : 'Test Mark Karein'}</span>
                    </button>

                    {order.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => setCancelOpen(true)}
                        className="inline-flex items-center gap-1.5 bg-[var(--danger-soft)] border border-[var(--danger-border)] hover:opacity-90 text-[var(--danger-text)] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
                      >
                        {isCompletedOrDelivered ? (
                          <>
                            <RotateCcw className="w-4 h-4" />
                            <span>Void / Refund Bill</span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            <span>Cancel Order</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {order.status === 'cancelled' && (
                  <div className="bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-xl p-3.5 text-xs text-[var(--danger-text)] space-y-1">
                    <div>
                      <span className="font-black">
                        {isVoided ? 'Void / Refund Record (Original bill audit ke liye mehfooz hai): ' : 'Cancel Reason: '}
                      </span>
                      {order.cancel_reason || 'Wajah darj nahi'}
                    </div>
                    {order.cancelled_at && (
                      <div className="opacity-85">Time: {formatPktDateTime(order.cancelled_at)}</div>
                    )}
                  </div>
                )}

                {(order.source === 'online' || Boolean(order.customer_phone || order.customer_name)) && (
                  <div className="bg-[var(--bg)] border border-[var(--border)] rounded-xl p-4 text-sm space-y-2">
                    {order.customer_name && (
                      <div className="font-bold text-[var(--text)]">{order.customer_name}</div>
                    )}
                    {order.customer_phone && (
                      <div className="flex flex-wrap items-center gap-3">
                        {customerWaDirectUrl ? (
                          <>
                            <a
                              href={customerWaDirectUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid="admin-customer-wa-link"
                              title="WhatsApp par direct message bhejein"
                              className="inline-flex items-center gap-1.5 text-[var(--success-text)] font-bold hover:underline"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{order.customer_phone}</span>
                            </a>
                            <a
                              href={`tel:${order.customer_phone}`}
                              className="inline-flex items-center gap-1 text-xs text-[var(--accent-strong)] font-bold hover:underline"
                            >
                              <Phone className="w-3 h-3 shrink-0" />
                              <span>Call</span>
                            </a>
                          </>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-[var(--muted)] font-bold">
                            <Phone className="w-3.5 h-3.5 shrink-0" />
                            <span>{order.customer_phone}</span>
                          </span>
                        )}
                      </div>
                    )}
                    {order.customer_address && (
                      <div className="text-xs text-[var(--muted)]">{order.customer_address}</div>
                    )}
                    {order.note && (
                      <div className="text-xs text-[var(--warning-text)] pt-0.5">Note: {order.note}</div>
                    )}

                    {waMessages.length > 0 && order.customer_phone && (
                      <div className="pt-2 border-t border-[var(--border)]">
                        <div className="text-[11px] font-bold text-[var(--muted)] mb-1.5">
                          WhatsApp Status Update Bhejen:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {waMessages.map((msg) => {
                            const tplUrl = buildCustomerCustomWhatsAppUrl(order.customer_phone, msg.text);
                            if (!tplUrl) return null;
                            return (
                              <a
                                key={msg.label}
                                href={tplUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 bg-[var(--success-soft)] border border-[var(--success-border)] text-[var(--success-text)] hover:opacity-85 font-bold text-[11px] px-2.5 py-1 rounded-full"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>{msg.label}</span>
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-black text-[var(--text)] mb-2">Items</h3>
                  <div className="divide-y divide-[var(--border)] text-sm tabular-nums">
                    {(order.items ?? []).map((it) => (
                      <div key={it.id} className="py-2.5 flex justify-between gap-3">
                        <div>
                          <div className="font-bold text-[var(--text)]">{it.name_snapshot}</div>
                          <div className="text-xs text-[var(--muted)]">
                            {it.quantity} × {formatRs(it.rate_snapshot)}
                          </div>
                        </div>
                        <div className="font-black text-[var(--price)]">{formatRs(it.line_total)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-dashed border-[var(--dashed-border)] pt-3 space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-[var(--muted)]">
                    <span>Subtotal</span>
                    <span>{formatRs(order.subtotal)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-[var(--danger-text)]">
                      <span>Discount</span>
                      <span>-{formatRs(order.discount)}</span>
                    </div>
                  )}
                  {order.delivery_fee > 0 && (
                    <div className="flex justify-between text-[var(--muted)]">
                      <span>Delivery Fee</span>
                      <span>{formatRs(order.delivery_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-black text-[var(--text)] pt-1">
                    <span>Total ({order.payment_status})</span>
                    <span className="text-[var(--price)]">{formatRs(order.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5">
              <h3 className="text-base font-black text-[var(--text)] mb-3">Status &amp; Audit History</h3>
              {!order.history || order.history.length === 0 ? (
                <p className="text-xs text-[var(--muted)]">Koi status history nahi.</p>
              ) : (
                <ol className="space-y-3 text-xs">
                  {order.history.map((h) => (
                    <li key={h.id} className="border-b border-[var(--border)] pb-2.5 last:border-0">
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={h.to_status} />
                        <span className="text-[var(--muted)]">{formatPktDateTime(h.created_at)}</span>
                      </div>
                      {h.changed_by_name && (
                        <div className="text-[var(--soft)] mt-1">By: {h.changed_by_name}</div>
                      )}
                      {h.note && <div className="text-[var(--warning-text)] mt-0.5">{h.note}</div>}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </div>

      <ReceiptModal
        order={receiptOpen && order ? order : null}
        settings={settings}
        title={order ? `Order #${order.order_no} Receipt` : undefined}
        onClose={() => setReceiptOpen(false)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title={isCompletedOrDelivered ? 'Bill Void / Refund Karein?' : 'Order Cancel Karein?'}
        message={
          isCompletedOrDelivered
            ? 'Original bill audit ke liye mehfooz rahega, lekin totals, dashboard aur reports se nikal diya jayega. Wajah likhna lazmi hai.'
            : 'Order delete nahi hoga, cancelled mark hoga aur sales mein shamil nahi hoga. Wajah likhna zaroori hai.'
        }
        confirmLabel={isCompletedOrDelivered ? 'Void / Refund Bill' : 'Cancel Order'}
        loading={cancelOrVoidMutation.isPending}
        onCancel={() => setCancelOpen(false)}
        onConfirm={() => {
          if (!cancelReason.trim()) {
            showToast('Wajah (reason) likhna lazmi hai', 'error');
            return;
          }
          cancelOrVoidMutation.mutate();
        }}
      >
        <input
          type="text"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder={
            isCompletedOrDelivered
              ? 'Maslan: Test bill #14 / Galat bill entry / Customer refund'
              : 'Wajah likhein... maslan: Customer ne cancel kiya'
          }
          className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--placeholder)] text-sm outline-none focus:border-[var(--danger)]"
        />
      </ConfirmDialog>
    </AdminLayout>
  );
}
