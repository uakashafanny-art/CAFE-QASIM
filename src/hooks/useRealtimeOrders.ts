import { useEffect, useRef } from 'react';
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

  const onNewOrderRef = useRef(options.onNewOnlineOrder);
  const showToastRef = useRef(showToast);
  onNewOrderRef.current = options.onNewOnlineOrder;
  showToastRef.current = showToast;

  useEffect(() => {
    if (!options.enabled) return;

    const handleMockOrder = (e: Event) => {
      const order = (e as CustomEvent<Order>).detail;
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-detail'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      if (order?.source === 'online') {
        showToastRef.current(`Naya online order #${order.order_no}`, 'info');
        onNewOrderRef.current?.(order.order_no);
      }
    };

    window.addEventListener(MOCK_ORDER_EVENT, handleMockOrder);

    let cancelled = false;
    let activeClient: SupabaseClient | null = null;
    let activeChannel: RealtimeChannel | null = null;

    getReadySupabase()
      .then((client) => {
        if (cancelled || !client) return;
        activeClient = client;
        activeChannel = client
          .channel('cafe-qasim-orders-realtime')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'orders' },
            (payload) => {
              queryClient.invalidateQueries({ queryKey: ['orders'] });
              queryClient.invalidateQueries({ queryKey: ['order-detail'] });
              queryClient.invalidateQueries({ queryKey: ['dashboard-today'] });
              queryClient.invalidateQueries({ queryKey: ['reports'] });
              if (payload.eventType === 'INSERT') {
                const row = payload.new as Partial<Order>;
                if (row.source === 'online' && row.order_no) {
                  showToastRef.current(`Naya online order #${row.order_no}`, 'info');
                  onNewOrderRef.current?.(row.order_no);
                }
              }
            }
          )
          .subscribe();
      })
      .catch(() => {
        // ignore realtime init failure; 30s query polling still covers updates
      });

    return () => {
      cancelled = true;
      window.removeEventListener(MOCK_ORDER_EVENT, handleMockOrder);
      if (activeClient && activeChannel) {
        void activeClient.removeChannel(activeChannel);
      }
    };
  }, [options.enabled, queryClient]);
}
