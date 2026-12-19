import { getReadySupabase } from '../lib/supabaseClient';
import { getPktToday } from '../lib/format';
import { calculatePosTotals, getNextOnlineStatus, normalizeOrderMoney } from '../lib/calculations';
import { unwrapSingleRpc } from '../lib/rpcNormalize';
import { normalizePkPhone, validateCheckoutInput } from '../lib/validators';
import type {
  CreateCounterOrderPayload,
  Order,
  OrderItem,
  OrderSource,
  OrderStatus,
  PlaceOnlineOrderPayload,
  TrackOrderResponse,
} from '../types/db';
import { emitMockOrderEvent, loadMockDb, updateMockDb } from './mockStore';

export interface ListOrdersFilter {
  source?: OrderSource | 'all';
  status?: OrderStatus | 'all';
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  page?: number;
  pageSize?: number;
}

export const ordersService = {
  async placeOnlineOrder(payload: PlaceOnlineOrderPayload): Promise<{ order_no: number; total: number }> {
    const check = validateCheckoutInput(payload);
    if (!check.valid) {
      const firstErr =
        check.errors.customer_name || check.errors.customer_phone || check.errors.customer_address || 'Invalid form';
      throw new Error(firstErr);
    }
    if (!payload.items.length) {
      throw new Error('Cart khali hai. Pehle items add karein.');
    }

    let client: Awaited<ReturnType<typeof getReadySupabase>>;
    try {
      client = await getReadySupabase();
    } catch (error) {
      throw new Error(`Order nahi gaya — dobara koshish karein ya call karein +92 300 3099954${error instanceof Error ? ` (${error.message})` : ''}`);
    }
    if (!client) {
      let resultOrder!: Order;
      updateMockDb((db) => {
        if (!db.settings.online_orders_enabled) {
          throw new Error('Abhi online orders band hain. Meherbani farma kar call karein.');
        }

        let nextId = db.nextId;
        const orderId = `ord-${db.nextOrderNo}`;
        const orderNo = db.nextOrderNo;
        const nowIso = new Date().toISOString();

        const orderItems: OrderItem[] = payload.items.map((req) => {
          nextId += 1;
          if (req.type === 'deal') {
            const deal = db.deals.find((d) => d.id === req.id);
            if (!deal || !deal.is_active || !deal.is_available) {
              throw new Error('Selected deal abhi dastiyab nahi hai.');
            }
            const qty = Math.max(1, Math.min(20, req.qty));
            return {
              id: nextId,
              order_id: orderId,
              item_type: 'deal',
              menu_item_id: null,
              deal_id: deal.id,
              name_snapshot: deal.name,
              rate_snapshot: deal.price,
              quantity: qty,
              line_total: deal.price * qty,
            };
          }
          const item = db.menu_items.find((m) => m.id === req.id);
          if (!item || !item.is_active || !item.is_available) {
            throw new Error(`Item "${item?.name ?? req.id}" abhi khatam hai.`);
          }
          const qty = Math.max(1, Math.min(20, req.qty));
          return {
            id: nextId,
            order_id: orderId,
            item_type: 'item',
            menu_item_id: item.id,
            deal_id: null,
            name_snapshot: item.name,
            rate_snapshot: item.rate,
            quantity: qty,
            line_total: item.rate * qty,
          };
        });

        const subtotal = orderItems.reduce((s, it) => s + it.line_total, 0);
        const minOrder = db.settings.min_order > 0 ? db.settings.min_order : 200;
        if (subtotal < minOrder) {
          throw new Error(`Minimum order Rs ${minOrder} hona zaroori hai.`);
        }

        const deliveryFee = db.settings.delivery_fee;
        const total = subtotal + deliveryFee;

        resultOrder = {
          id: orderId,
          order_no: orderNo,
          source: 'online',
          status: 'new',
          payment_method: 'cash',
          payment_status: 'pending',
          customer_name: payload.customer_name.trim(),
          customer_phone: normalizePkPhone(payload.customer_phone.trim()),
          customer_address: payload.customer_address.trim(),
          note: payload.note?.trim() || null,
          subtotal,
          discount: 0,
          delivery_fee: deliveryFee,
          total,
          amount_received: null,
          change_given: null,
          cancel_reason: null,
          cancelled_by: null,
          cancelled_at: null,
          created_by: null,
          updated_by: null,
          business_date: getPktToday(),
          created_at: nowIso,
          updated_at: nowIso,
          items: orderItems,
          history: [
            {
              id: ++nextId,
              order_id: orderId,
              from_status: null,
              to_status: 'new',
              changed_by: null,
              changed_by_name: 'Online Customer',
              note: null,
              created_at: nowIso,
            },
          ],
        };

        return {
          ...db,
          nextId,
          nextOrderNo: orderNo + 1,
          orders: [resultOrder, ...db.orders],
        };
      });

      emitMockOrderEvent(resultOrder);
      return { order_no: resultOrder.order_no, total: resultOrder.total };
    }

    const { data, error } = await client.rpc('place_online_order', {
      payload: {
        ...payload,
        customer_phone: normalizePkPhone(payload.customer_phone),
      },
    });
    if (error) {
      const serverMessage = error.message.toLowerCase();
      if (serverMessage.includes('online orders are disabled')) {
        throw new Error('Abhi online orders band hain. Meherbani farma kar call karein.');
      }
      if (serverMessage.includes('minimum order amount')) {
        throw new Error(error.message);
      }
      if (serverMessage.includes('one or more items are unavailable')) {
        throw new Error('Aap ke cart mein koi item ya deal khatam hai. Cart check karein.');
      }
      if (serverMessage.includes('valid name, pakistani mobile number and address')) {
        throw new Error('Barah-e-karam sahi naam, Pakistani mobile number aur address dein.');
      }
      if (
        serverMessage.includes('order must contain') ||
        serverMessage.includes('invalid item quantity') ||
        serverMessage.includes('invalid order item type')
      ) {
        throw new Error(error.message);
      }
      throw new Error('Order nahi gaya — dobara koshish karein ya call karein +92 300 3099954');
    }
    const parsed = unwrapSingleRpc<{ order_no: number; total: number }>(data);
    if (!parsed) throw new Error('Order save nahi ho saka.');
    return parsed;
  },

  async trackOrder(orderNo: number, phone: string): Promise<TrackOrderResponse | null> {
    const normalized = normalizePkPhone(phone.trim());
    let client: Awaited<ReturnType<typeof getReadySupabase>>;
    try {
      client = await getReadySupabase();
    } catch (error) {
      throw new Error('Order track nahi ho saka. Dobara koshish karein.');
    }
    if (!client) {
      const db = loadMockDb();
      const found = db.orders.find(
        (o) =>
          o.order_no === Number(orderNo) &&
          o.customer_phone &&
          normalizePkPhone(o.customer_phone) === normalized
      );
      if (!found) return null;
      return {
        order_no: found.order_no,
        status: found.status,
        created_at: found.created_at,
        total: found.total,
        delivery_fee: found.delivery_fee,
        items: (found.items ?? []).map((it) => ({
          name: it.name_snapshot,
          qty: it.quantity,
          rate: it.rate_snapshot,
          line_total: it.line_total,
        })),
      };
    }

    const { data, error } = await client.rpc('track_order', {
      p_order_no: orderNo,
      p_phone: normalized,
    });
    if (error) throw new Error(error.message);
    const raw = unwrapSingleRpc<TrackOrderResponse>(data);
    if (!raw) return null;
    const rawDelivery = Number(raw.delivery_fee ?? 0) || 0;
    const itemsSum = (raw.items ?? []).reduce((s, it) => s + (Number(it.line_total ?? Number(it.rate ?? 0) * Number(it.qty ?? 0)) || 0), 0);
    const rawTotal = Number(raw.total ?? 0) || 0;
    const deliveryFee = rawDelivery > 0 ? rawDelivery : rawTotal > itemsSum ? rawTotal - itemsSum : 0;
    return {
      ...raw,
      delivery_fee: deliveryFee,
      total: Math.max(rawTotal, itemsSum + deliveryFee),
    };
  },

  async createCounterOrder(
    payload: CreateCounterOrderPayload,
    staffUser?: { id: string; full_name: string }
  ): Promise<Order> {
    if (!payload.items.length) {
      throw new Error('POS cart khali hai.');
    }

    const client = await getReadySupabase();
    if (!client) {
      let createdOrder!: Order;
      updateMockDb((db) => {
        let nextId = db.nextId;
        const orderNo = db.nextOrderNo;
        const orderId = `ord-${orderNo}`;
        const nowIso = new Date().toISOString();

        const orderItems: OrderItem[] = payload.items.map((req) => {
          nextId += 1;
          if (req.type === 'deal') {
            const deal = db.deals.find((d) => d.id === req.id);
            if (!deal || !deal.is_available) {
              throw new Error(`Deal "${deal?.name ?? req.id}" available nahi hai.`);
            }
            return {
              id: nextId,
              order_id: orderId,
              item_type: 'deal',
              menu_item_id: null,
              deal_id: deal.id,
              name_snapshot: deal.name,
              rate_snapshot: deal.price,
              quantity: req.qty,
              line_total: deal.price * req.qty,
            };
          }
          const item = db.menu_items.find((m) => m.id === req.id);
          if (!item || !item.is_available) {
            throw new Error(`Item "${item?.name ?? req.id}" khatam hai.`);
          }
          return {
            id: nextId,
            order_id: orderId,
            item_type: 'item',
            menu_item_id: item.id,
            deal_id: null,
            name_snapshot: item.name,
            rate_snapshot: item.rate,
            quantity: req.qty,
            line_total: item.rate * req.qty,
          };
        });

        const totals = calculatePosTotals({
          items: orderItems.map((it) => ({ rate: it.rate_snapshot, qty: it.quantity })),
          discountType: payload.discount_type,
          discountValue: payload.discount_value,
          deliveryFee: payload.delivery_fee,
          amountReceived: payload.amount_received,
        });

        createdOrder = {
          id: orderId,
          order_no: orderNo,
          source: 'counter',
          status: 'completed',
          payment_method: 'cash',
          payment_status: 'paid',
          customer_name: payload.customer_name?.trim() || null,
          customer_phone: payload.customer_phone?.trim() || null,
          customer_address: null,
          note: payload.note?.trim() || null,
          subtotal: totals.subtotal,
          discount: totals.discount,
          delivery_fee: totals.deliveryFee,
          total: totals.total,
          amount_received: payload.amount_received,
          change_given: totals.changeGiven,
          cancel_reason: null,
          cancelled_by: null,
          cancelled_at: null,
          created_by: staffUser?.id ?? 'owner-1',
          created_by_name: staffUser?.full_name ?? 'Owner',
          updated_by: staffUser?.id ?? 'owner-1',
          business_date: getPktToday(),
          created_at: nowIso,
          updated_at: nowIso,
          items: orderItems,
          history: [
            {
              id: ++nextId,
              order_id: orderId,
              from_status: null,
              to_status: 'completed',
              changed_by: staffUser?.id ?? 'owner-1',
              changed_by_name: staffUser?.full_name ?? 'Owner',
              note: 'Counter POS bill',
              created_at: nowIso,
            },
          ],
        };

        return {
          ...db,
          nextId,
          nextOrderNo: orderNo + 1,
          orders: [createdOrder, ...db.orders],
        };
      });

      return createdOrder;
    }

    const { data, error } = await client.rpc('create_counter_order', { payload });
    if (error) throw new Error(`POS bill save nahi hua: ${error.message}`);
    const rpcRes = unwrapSingleRpc<{ id: string }>(data);
    if (!rpcRes?.id) throw new Error('Order saved lekin ID wapas nahi aayi.');
    const full = await this.getById(rpcRes.id);
    if (!full) throw new Error('Order saved but details could not be loaded.');
    return full;
  },

  async list(filter: ListOrdersFilter = {}): Promise<{ orders: Order[]; totalCount: number }> {
    const page = filter.page ?? 1;
    const pageSize = filter.pageSize ?? 25;

    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      let list = [...db.orders];

      if (filter.source && filter.source !== 'all') {
        list = list.filter((o) => o.source === filter.source);
      }
      if (filter.status && filter.status !== 'all') {
        list = list.filter((o) => o.status === filter.status);
      }
      if (filter.dateFrom) {
        list = list.filter((o) => o.business_date >= filter.dateFrom!);
      }
      if (filter.dateTo) {
        list = list.filter((o) => o.business_date <= filter.dateTo!);
      }
      if (filter.search?.trim()) {
        const q = filter.search.trim().toLowerCase();
        list = list.filter(
          (o) =>
            String(o.order_no).includes(q) ||
            (o.customer_phone ?? '').toLowerCase().includes(q) ||
            (o.customer_name ?? '').toLowerCase().includes(q)
        );
      }

      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      const start = (page - 1) * pageSize;
      return {
        orders: list.slice(start, start + pageSize),
        totalCount: list.length,
      };
    }

    let query = client
      .from('orders')
      .select('*, order_items(*)', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (filter.source && filter.source !== 'all') {
      query = query.eq('source', filter.source);
    }
    if (filter.status && filter.status !== 'all') {
      query = query.eq('status', filter.status);
    }
    if (filter.dateFrom) {
      query = query.gte('business_date', filter.dateFrom);
    }
    if (filter.dateTo) {
      query = query.lte('business_date', filter.dateTo);
    }
    if (filter.search?.trim()) {
      const q = filter.search.trim();
      if (/^\d+$/.test(q)) {
        query = query.or(`order_no.eq.${q},customer_phone.ilike.%${q}%`);
      } else {
        query = query.or(`customer_phone.ilike.%${q}%,customer_name.ilike.%${q}%`);
      }
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await query.range(from, to);
    if (error) throw new Error(error.message);

    const orders: Order[] = (data ?? []).map((row: Record<string, unknown>) =>
      normalizeOrderMoney({
        ...(row as unknown as Order),
        items: Array.isArray(row.order_items) ? (row.order_items as OrderItem[]) : [],
      }) as Order
    );

    return { orders, totalCount: count ?? orders.length };
  },

  async getById(id: string): Promise<Order | null> {
    const client = await getReadySupabase();
    if (!client) {
      const db = loadMockDb();
      return db.orders.find((o) => o.id === id) ?? null;
    }

    const { data, error } = await client
      .from('orders')
      .select('*, order_items(*), order_status_history(*)')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    const row = data as Record<string, unknown>;
    const rawHistory = Array.isArray(row.order_status_history)
      ? ([...(row.order_status_history as NonNullable<Order['history']>)]).sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
      : [];
    return normalizeOrderMoney({
      ...(row as unknown as Order),
      items: Array.isArray(row.order_items) ? (row.order_items as OrderItem[]) : [],
      history: rawHistory,
    }) as Order;
  },

  async updateStatus(
    orderId: string,
    newStatus: OrderStatus,
    note?: string,
    staffUser?: { id: string; full_name: string }
  ): Promise<void> {
    const client = await getReadySupabase();
    if (!client) {
      updateMockDb((db) => {
        let nextId = db.nextId;
        const orders = db.orders.map((o) => {
          if (o.id !== orderId) return o;
          if (o.source === 'counter') {
            throw new Error('Counter order ka status change nahi hota.');
          }
          const expectedNext = getNextOnlineStatus(o.status);
          if (expectedNext !== newStatus) {
            throw new Error(`Invalid status transition: ${o.status} -> ${newStatus}`);
          }
          const nowIso = new Date().toISOString();
          nextId += 1;
          return {
            ...o,
            status: newStatus,
            payment_status: newStatus === 'delivered' ? 'paid' : o.payment_status,
            updated_by: staffUser?.id ?? 'owner-1',
            updated_at: nowIso,
            history: [
              ...(o.history ?? []),
              {
                id: nextId,
                order_id: o.id,
                from_status: o.status,
                to_status: newStatus,
                changed_by: staffUser?.id ?? 'owner-1',
                changed_by_name: staffUser?.full_name ?? 'Owner',
                note: note ?? null,
                created_at: nowIso,
              },
            ],
          };
        });
        return { ...db, nextId, orders };
      });
      return;
    }

    // Snapshot stored money fields before RPC so a buggy trigger/RPC can never drop delivery_fee or total.
    const before = await this.getById(orderId);
    const { error } = await client.rpc('update_order_status', {
      p_order_id: orderId,
      p_new_status: newStatus,
      p_note: note ?? null,
    });
    if (error) throw new Error(error.message);

    if (before && (before.delivery_fee > 0 || before.total > before.subtotal - before.discount)) {
      const after = await this.getById(orderId);
      if (after && (after.delivery_fee < before.delivery_fee || after.total < before.total)) {
        await client
          .from('orders')
          .update({
            subtotal: before.subtotal,
            discount: before.discount,
            delivery_fee: before.delivery_fee,
            total: before.total,
          })
          .eq('id', orderId);
      }
    }
  },

  async cancelOrder(
    orderId: string,
    reason: string,
    staffUser?: { id: string; full_name: string }
  ): Promise<void> {
    if (!reason.trim()) {
      throw new Error('Cancel karne ki wajah (reason) likhna zaroori hai.');
    }

    const client = await getReadySupabase();
    if (!client) {
      updateMockDb((db) => {
        let nextId = db.nextId;
        const orders = db.orders.map((o) => {
          if (o.id !== orderId) return o;
          if (o.status === 'cancelled') return o;
          const nowIso = new Date().toISOString();
          nextId += 1;
          return {
            ...o,
            status: 'cancelled' as OrderStatus,
            payment_status: 'cancelled' as const,
            cancel_reason: reason.trim(),
            cancelled_by: staffUser?.id ?? 'owner-1',
            cancelled_at: nowIso,
            updated_by: staffUser?.id ?? 'owner-1',
            updated_at: nowIso,
            history: [
              ...(o.history ?? []),
              {
                id: nextId,
                order_id: o.id,
                from_status: o.status,
                to_status: 'cancelled' as OrderStatus,
                changed_by: staffUser?.id ?? 'owner-1',
                changed_by_name: staffUser?.full_name ?? 'Owner',
                note: reason.trim(),
                created_at: nowIso,
              },
            ],
          };
        });
        return { ...db, nextId, orders };
      });
      return;
    }

    const { error } = await client.rpc('cancel_order', {
      p_order_id: orderId,
      p_reason: reason.trim(),
    });
    if (error) throw new Error(error.message);
  },

  async voidOrder(
    orderId: string,
    reason: string,
    staffUser?: { id: string; full_name: string }
  ): Promise<void> {
    const cleanReason = reason.trim();
    if (!cleanReason) {
      throw new Error('Void / Refund karne ki wajah (reason) likhna lazmi hai.');
    }
    const taggedReason = `[VOID/REFUND] ${cleanReason}`;

    const client = await getReadySupabase();
    if (!client) {
      updateMockDb((db) => {
        let nextId = db.nextId;
        const orders = db.orders.map((o) => {
          if (o.id !== orderId) return o;
          if (o.status === 'cancelled') return o;
          const nowIso = new Date().toISOString();
          nextId += 1;
          return {
            ...o,
            status: 'cancelled' as OrderStatus,
            payment_status: 'cancelled' as const,
            cancel_reason: taggedReason,
            cancelled_by: staffUser?.id ?? 'owner-1',
            cancelled_at: nowIso,
            updated_by: staffUser?.id ?? 'owner-1',
            updated_at: nowIso,
            history: [
              ...(o.history ?? []),
              {
                id: nextId,
                order_id: o.id,
                from_status: o.status,
                to_status: 'cancelled' as OrderStatus,
                changed_by: staffUser?.id ?? 'owner-1',
                changed_by_name: staffUser?.full_name ?? 'Owner',
                note: taggedReason,
                created_at: nowIso,
              },
            ],
          };
        });
        return { ...db, nextId, orders };
      });
      return;
    }

    const before = await this.getById(orderId);
    const nowIso = new Date().toISOString();

    // Try cancel_order RPC first; if it rejects completed/delivered bills, perform direct audited void update.
    const { error: rpcErr } = await client.rpc('cancel_order', {
      p_order_id: orderId,
      p_reason: taggedReason,
    });

    if (rpcErr) {
      const { error: updErr } = await client
        .from('orders')
        .update({
          status: 'cancelled',
          payment_status: 'cancelled',
          cancel_reason: taggedReason,
          cancelled_by: staffUser?.id ?? null,
          cancelled_at: nowIso,
          updated_by: staffUser?.id ?? null,
          updated_at: nowIso,
          ...(before
            ? {
                subtotal: before.subtotal,
                discount: before.discount,
                delivery_fee: before.delivery_fee,
                total: before.total,
              }
            : {}),
        })
        .eq('id', orderId);
      if (updErr) throw new Error(updErr.message);

      // Keep audit trail in order_status_history (best-effort if RLS allows insert)
      await client.from('order_status_history').insert({
        order_id: orderId,
        from_status: before?.status ?? null,
        to_status: 'cancelled',
        changed_by: staffUser?.id ?? null,
        changed_by_name: staffUser?.full_name ?? 'Owner',
        note: taggedReason,
      });
    }
  },
};
