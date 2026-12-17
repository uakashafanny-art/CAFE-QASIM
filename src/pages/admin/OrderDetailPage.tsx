import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Phone, Printer, XCircle } from 'lucide-react';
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
import { formatPktDateTime, formatRs } from '../../lib/format';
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
  });

  const statusMutation = useMutation({
    mutationFn: (nextStatus: OrderStatus) =>
      ordersService.updateStatus(
        order!.id,
        nextStatus,
        undefined,
        user ? { id: user.id, full_name: user.full_name } : undefined
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      showToast('Status update ho gaya', 'success');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Status update fail ho gaya', 'error');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      ordersService.cancelOrder(
        order!.id,
        cancelReason,
        user ? { id: user.id, full_name: user.full_name } : undefined
      ),
    onSuccess: () => {
      setCancelOpen(false);
      setCancelReason('');
      queryClient.invalidateQueries({ queryKey: ['order-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
      showToast('Order cancel ho gaya', 'info');
    },
    onError: (err) => {
      showToast(err instanceof Error ? err.message : 'Cancel fail ho gaya', 'error');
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

  const isOwner = user?.role === 'owner';
  const nextStatus = order && order.source === 'online' ? getNextOnlineStatus(order.status) : null;

  return (
    <AdminLayout title={order ? `Order #${order.order_no}` : 'Order Detail'}>
      <div className="space-y-4">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 text-sm font-bold text-[#a7d8cb] hover:text-[#fb923c]"
        >
          <ArrowLeft className="w-4 h-4" />
          Orders List Par Wapas
        </Link>

        {isLoading ? (
          <div className="h-64 bg-[#08302a] rounded-2xl animate-pulse" />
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
              <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#0e5a4d] pb-3">
                  <div>
                    <div className="flex items-center gap-3">
                      <h2 className="text-2xl font-black text-white font-mono-num">
                        #{order.order_no}
                      </h2>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-xs text-[#a7d8cb] mt-1">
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
                        className="inline-flex items-center gap-1.5 bg-[#f97316] hover:bg-[#fb923c] text-white font-black text-xs px-4 py-2.5 rounded-full cursor-pointer"
                      >
                        <span>Next: {nextStatus.replace(/_/g, ' ')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handlePrint}
                      className="inline-flex items-center gap-1.5 bg-[#0b453c] hover:bg-[#0e5a4d] text-white font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print Receipt</span>
                    </button>

                    {isOwner && order.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => setCancelOpen(true)}
                        className="inline-flex items-center gap-1.5 bg-[#ef4444]/15 hover:bg-[#ef4444]/30 text-[#fca5a5] font-bold text-xs px-4 py-2.5 rounded-full cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Cancel Order</span>
                      </button>
                    )}
                  </div>
                </div>

                {order.status === 'cancelled' && order.cancel_reason && (
                  <div className="bg-[#ef4444]/15 border border-[#ef4444]/40 rounded-xl p-3 text-xs text-[#fecaca]">
                    <span className="font-black">Cancel Reason: </span>
                    {order.cancel_reason}
                  </div>
                )}

                {order.source === 'online' && (
                  <div className="bg-[#06231f] border border-[#0e5a4d] rounded-xl p-4 text-sm space-y-1">
                    <div className="font-bold text-white">{order.customer_name}</div>
                    {order.customer_phone && (
                      <a
                        href={`tel:${order.customer_phone}`}
                        className="inline-flex items-center gap-1.5 text-[#fb923c] font-bold"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        {order.customer_phone}
                      </a>
                    )}
                    <div className="text-xs text-[#a7d8cb]">{order.customer_address}</div>
                    {order.note && (
                      <div className="text-xs text-[#fde047] pt-1">Note: {order.note}</div>
                    )}
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-black text-white mb-2">Items</h3>
                  <div className="divide-y divide-[#0e5a4d] text-sm tabular-nums">
                    {(order.items ?? []).map((it) => (
                      <div key={it.id} className="py-2.5 flex justify-between gap-3">
                        <div>
                          <div className="font-bold text-white">{it.name_snapshot}</div>
                          <div className="text-xs text-[#a7d8cb]">
                            {it.quantity} × {formatRs(it.rate_snapshot)}
                          </div>
                        </div>
                        <div className="font-black text-[#fb923c]">{formatRs(it.line_total)}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-dashed border-[#2b7a68] pt-3 space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-[#a7d8cb]">
                    <span>Subtotal</span>
                    <span>{formatRs(order.subtotal)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-[#fca5a5]">
                      <span>Discount</span>
                      <span>-{formatRs(order.discount)}</span>
                    </div>
                  )}
                  {order.delivery_fee > 0 && (
                    <div className="flex justify-between text-[#a7d8cb]">
                      <span>Delivery Fee</span>
                      <span>{formatRs(order.delivery_fee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-lg font-black text-white pt-1">
                    <span>Total ({order.payment_status})</span>
                    <span className="text-[#fb923c]">{formatRs(order.total)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-5">
              <h3 className="text-base font-black text-white mb-3">Status History</h3>
              {!order.history || order.history.length === 0 ? (
                <p className="text-xs text-[#a7d8cb]">Koi status history nahi.</p>
              ) : (
                <ol className="space-y-3 text-xs">
                  {order.history.map((h) => (
                    <li key={h.id} className="border-b border-[#0e5a4d]/60 pb-2.5 last:border-0">
                      <div className="flex items-center justify-between gap-2">
                        <StatusBadge status={h.to_status} />
                        <span className="text-[#a7d8cb]">{formatPktDateTime(h.created_at)}</span>
                      </div>
                      {h.changed_by_name && (
                        <div className="text-[#d7f0e8] mt-1">By: {h.changed_by_name}</div>
                      )}
                      {h.note && <div className="text-[#fde047] mt-0.5">{h.note}</div>}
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
        title="Order Cancel Karein?"
        message="Order delete nahi hoga, cancelled mark hoga aur sales mein shamil nahi hoga. Wajah likhna zaroori hai."
        confirmLabel="Cancel Order"
        loading={cancelMutation.isPending}
        onCancel={() => setCancelOpen(false)}
        onConfirm={() => {
          if (!cancelReason.trim()) {
            showToast('Cancel karne ki wajah likhein', 'error');
            return;
          }
          cancelMutation.mutate();
        }}
      >
        <input
          type="text"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          placeholder="Wajah likhein... maslan: Customer ne cancel kiya"
          className="w-full px-3.5 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] text-white text-sm outline-none focus:border-[#ef4444]"
        />
      </ConfirmDialog>
    </AdminLayout>
  );
}
