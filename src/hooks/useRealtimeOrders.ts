import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import { getReadySupabase } from '../lib/supabaseClient';
import { MOCK_ORDER_EVENT } from '../services/mockStore';
import type { Order } from '../types/db';
import { useToast } from '../context/ToastContext';

export function useRealtimeOrders(options: {
  enabled: boolean;
  onNewOnlineOrder?: (orderNo: number) => void;
}) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  useEffect(() => {
    if (!options.enabled) return;

    const handleMockOrder = (e: Event) => {
      const order = (e as CustomEvent<Order>).detail;
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
      if (order?.source === 'online') {
        showToast(`Naya online order #${order.order_no}`, 'info');
        options.onNewOnlineOrder?.(order.order_no);
      }
    };

    window.addEventListener(MOCK_ORDER_EVENT, handleMockOrder);

    let cancelled = false;
    let activeClient: SupabaseClient | null = null;
    let activeChannel: RealtimeChannel | null = null;

    getReadySupabase().then((client) => {
      if (cancelled || !client) return;
      activeClient = client;
      activeChannel = client
        .channel('cafe-qasim-orders-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'orders' },
          (payload) => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
            queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
            if (payload.eventType === 'INSERT') {
              const row = payload.new as Partial<Order>;
              if (row.source === 'online' && row.order_no) {
                showToast(`Naya online order #${row.order_no}`, 'info');
                options.onNewOnlineOrder?.(row.order_no);
              }
            }
          }
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      window.removeEventListener(MOCK_ORDER_EVENT, handleMockOrder);
      if (activeClient && activeChannel) {
        activeClient.removeChannel(activeChannel);
      }
    };
  }, [options.enabled, options.onNewOnlineOrder, queryClient, showToast]);
}
