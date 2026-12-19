import { getReadySupabase } from '../lib/supabaseClient';
import { getPktDayRangeIso, getPktToday, toPktBusinessDate } from '../lib/format';
import { calculatePosTotals, getNextOnlineStatus, normalizeOrderMoney } from '../lib/calculations';
import { getOrderRules } from '../lib/orderRules';
import { applyTestTagToNote, isTestOrder } from '../lib/testOrder';
import {
  calculateMaxRedeemablePoints,
  calculateRedemptionDiscountRs,
  clampRedeemPoints,
} from '../lib/loyalty';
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
import { loyaltyService } from './loyaltyService';
import { emitMockOrderEvent, loadMockDb, updateMockDb } from './mockStore';

export interface ListOrdersFilter {
  source?: OrderSource | 'all';
  status?: OrderStatus | 'all';
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  testFilter?: 'real' | 'test' | 'all';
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

    const normalizedPhone = normalizePkPhone(payload.customer_phone.trim());
    const requestedPts = Math.max(0, Math.floor(Number(payload.loyalty_points_redeemed) || 0));

    // Pre-validate redemption against loyalty account so discounts can never be spoofed
    let verifiedRedeemPts = 0;
    let verifiedDiscountRs = 0;
    if (requestedPts > 0) {
      const lookup = await loyaltyService.lookupByPhone(normalizedPhone);
      const roughItemsTotal = (() => {
        const db = loadMockDb();
        return payload.items.reduce((sum, req) => {
          if (req.type === 'deal') {
            const d = db.deals.find((x) => x.id === req.id);
            return sum + (d ? d.price * req.qty : 0);
          }
          const it = db.menu_items.find((x) => x.id === req.id);
          return sum + (it ? it.rate * req.qty : 0);
        }, 0);
      })();
      const maxAllowed = calculateMaxRedeemablePoints({
        balance: lookup.account?.points_balance ?? 0,
        subtotal: roughItemsTotal || Number(payload.loyalty_discount ?? 0) * 2,
        config: lookup.config,
      });
      verifiedRedeemPts = clampRedeemPoints(requestedPts, maxAllowed, lookup.config);
      verifiedDiscountRs = calculateRedemptionDiscountRs(verifiedRedeemPts, lookup.config);
    }

    const loyaltyNoteTag =
      verifiedRedeemPts > 0 ? `[LOYALTY: -${verifiedRedeemPts} pts = -Rs ${verifiedDiscountRs}]` : '';
    const mergedNote = [loyaltyNoteTag, payload.note?.trim()].filter(Boolean).join(' ') || undefined;

    const client = await getReadySupabase();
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
        const { minOrder } = getOrderRules(db.settings);
        if (subtotal < minOrder) {
          throw new Error(`Minimum order Rs ${minOrder} hona zaroori hai.`);
        }

        const safeDiscount = Math.min(subtotal, verifiedDiscountRs);
        const deliveryFee = db.settings.delivery_fee;
        const total = Math.max(0, subtotal - safeDiscount + deliveryFee);

        resultOrder = {
          id: orderId,
          order_no: orderNo,
          source: 'online',
          status: 'new',
          payment_method: 'cash',
          payment_status: 'pending',
          customer_name: payload.customer_name.trim(),
          customer_phone: normalizedPhone,
          customer_address: payload.customer_address.trim(),
          note: mergedNote || null,
          subtotal,
          discount: safeDiscount,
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
              note: loyaltyNoteTag || null,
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

      if (verifiedRedeemPts > 0 && resultOrder.discount > 0) {
        await loyaltyService.recordOrderRedemption({
          phone: normalizedPhone,
          customerName: resultOrder.customer_name,
          orderId: resultOrder.id,
          orderNo: resultOrder.order_no,
          pointsRedeemed: verifiedRedeemPts,
          discountRs: resultOrder.discount,
        });
      }

      emitMockOrderEvent(resultOrder);
      return { order_no: resultOrder.order_no, total: resultOrder.total };
    }

    const {
      loyalty_points_redeemed: _lpr,
      loyalty_discount: _ld,
      ...rpcPayload
    } = payload;
    const { data, error } = await client.rpc('place_online_order', {
      payload: {
        ...rpcPayload,
        customer_phone: normalizedPhone,
        note: mergedNote,
      },
    });
    if (error) throw new Error(error.message);
    const parsed = unwrapSingleRpc<{ order_no: number; total: number }>(data);
    if (!parsed) throw new Error('Order save nahi ho saka.');

    if (verifiedRedeemPts > 0 && verifiedDiscountRs > 0) {
      await loyaltyService.recordOrderRedemption({
        phone: normalizedPhone,
        customerName: payload.customer_name.trim(),
        orderId: `online-${parsed.order_no}`,
        orderNo: parsed.order_no,
        pointsRedeemed: verifiedRedeemPts,
        discountRs: verifiedDiscountRs,
      });
    }

    return {
      order_no: parsed.order_no,
      total: Math.max(0, parsed.total - verifiedDiscountRs),
    };
  },

  async trackOrder(orderNo: number, phone: string): Promise<TrackOrderResponse | null> {
    const normalized = normalizePkPhone(phone.trim());
    const client = await getReadySupabase();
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
        discount: found.discount,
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

      const cleanPhone = payload.customer_phone?.trim()
        ? normalizePkPhone(payload.customer_phone.trim())
        : null;
      if (cleanPhone && payload.loyalty_points_redeemed && payload.loyalty_points_redeemed > 0) {
        await loyaltyService.recordOrderRedemption({
          phone: cleanPhone,
          customerName: createdOrder.customer_name,
          orderId: createdOrder.id,
          orderNo: createdOrder.order_no,
          pointsRedeemed: payload.loyalty_points_redeemed,
          discountRs: payload.loyalty_discount ?? createdOrder.discount,
        });
      }
      if (cleanPhone) {
        await loyaltyService.recordOrderEarned({
          phone: cleanPhone,
          customerName: createdOrder.customer_name,
          orderId: createdOrder.id,
          orderNo: createdOrder.order_no,
          eligibleAmountRs: Math.max(0, createdOrder.subtotal - createdOrder.discount),
          orderTotalRs: createdOrder.total,
        });
      }

      return createdOrder;
    }

    const {
      loyalty_points_redeemed: _lpr,
      loyalty_discount: _ld,
      ...rpcPayload
    } = payload;
    const { data, error } = await client.rpc('create_counter_order', { payload: rpcPayload });
    if (error) throw new Error(error.message);
    const rpcRes = unwrapSingleRpc<{ id: string }>(data);
    if (!rpcRes?.id) throw new Error('Order saved lekin ID wapas nahi aayi.');
    const full = await this.getById(rpcRes.id);
    if (!full) throw new Error('Order saved but details could not be loaded.');

    const cleanPhone = payload.customer_phone?.trim()
      ? normalizePkPhone(payload.customer_phone.trim())
      : null;
    if (cleanPhone && payload.loyalty_points_redeemed && payload.loyalty_points_redeemed > 0) {
      await loyaltyService.recordOrderRedemption({
        phone: cleanPhone,
        customerName: full.customer_name,
        orderId: full.id,
        orderNo: full.order_no,
        pointsRedeemed: payload.loyalty_points_redeemed,
        discountRs: payload.loyalty_discount ?? full.discount,
      });
    }
    if (cleanPhone) {
      await loyaltyService.recordOrderEarned({
        phone: cleanPhone,
        customerName: full.customer_name,
        orderId: full.id,
        orderNo: full.order_no,
        eligibleAmountRs: Math.max(0, full.subtotal - full.discount),
        orderTotalRs: full.total,
      });
    }
    return full;
  },

  async list(filter: ListOrdersFilter = {}): Promise<{ orders: Order[]; totalCount: number }> {
    const page = filter.page ?? 1;
    const pageSize = filter.pageSize ?? 25;
    const testFilter = filter.testFilter ?? 'all';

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
      if (testFilter === 'real') {
        list = list.filter((o) => !isTestOrder(o));
      } else if (testFilter === 'test') {
        list = list.filter((o) => isTestOrder(o));
      }
      if (filter.dateFrom) {
        list = list.filter((o) => {
          const d = o.created_at ? toPktBusinessDate(o.created_at) : o.business_date;
          return d >= filter.dateFrom!;
        });
      }
      if (filter.dateTo) {
        list = list.filter((o) => {
          const d = o.created_at ? toPktBusinessDate(o.created_at) : o.business_date;
          return d <= filter.dateTo!;
        });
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
    const fromRange = filter.dateFrom ? getPktDayRangeIso(filter.dateFrom) : null;
    const toRange = filter.dateTo ? getPktDayRangeIso(filter.dateTo) : null;
    if (fromRange && toRange) {
      query = query.gte('created_at', fromRange.startIso).lte('created_at', toRange.endIso);
    } else if (fromRange) {
      query = query.gte('created_at', fromRange.startIso);
    } else if (toRange) {
      query = query.lte('created_at', toRange.endIso);
    } else {
      if (filter.dateFrom) query = query.gte('business_date', filter.dateFrom);
      if (filter.dateTo) query = query.lte('business_date', filter.dateTo);
    }
    if (filter.search?.trim()) {
      const q = filter.search.trim();
      if (/^\d+$/.test(q)) {
        query = query.or(`order_no.eq.${q},customer_phone.ilike.%${q}%`);
      } else {
        query = query.or(`customer_phone.ilike.%${q}%,customer_name.ilike.%${q}%`);
      }
    }

    if (testFilter !== 'all') {
      // Fetch matching window and filter client-side with isTestOrder() so [TEST] tag works even before migration 006
      const { data, error } = await query.limit(500);
      if (error) throw new Error(error.message);

      const allOrders: Order[] = (data ?? []).map((row: Record<string, unknown>) =>
        normalizeOrderMoney({
          ...(row as unknown as Order),
          items: Array.isArray(row.order_items) ? (row.order_items as OrderItem[]) : [],
        }) as Order
      );
      const filtered = allOrders.filter((o) => (testFilter === 'test' ? isTestOrder(o) : !isTestOrder(o)));
      const from = (page - 1) * pageSize;
      return {
        orders: filtered.slice(from, from + pageSize),
        totalCount: filtered.length,
      };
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
      let deliveredOrder: Order | null = null;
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
          const updated: Order = {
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
          if (newStatus === 'delivered') deliveredOrder = updated;
          return updated;
        });
        return { ...db, nextId, orders };
      });
      const done = deliveredOrder as Order | null;
      if (done && done.customer_phone) {
        await loyaltyService.recordOrderEarned({
          phone: done.customer_phone,
          customerName: done.customer_name,
          orderId: done.id,
          orderNo: done.order_no,
          eligibleAmountRs: Math.max(0, done.subtotal - done.discount),
          orderTotalRs: done.total,
        });
      }
      const changedOrder = loadMockDb().orders.find((o) => o.id === orderId);
      if (changedOrder) emitMockOrderEvent(changedOrder);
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

    if (newStatus === 'delivered' && before?.customer_phone) {
      await loyaltyService.recordOrderEarned({
        phone: before.customer_phone,
        customerName: before.customer_name,
        orderId: before.id,
        orderNo: before.order_no,
        eligibleAmountRs: Math.max(0, before.subtotal - before.discount),
        orderTotalRs: before.total,
      });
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
      let cancelledTarget: Order | null = null;
      updateMockDb((db) => {
        let nextId = db.nextId;
        const orders = db.orders.map((o) => {
          if (o.id !== orderId) return o;
          if (o.status === 'cancelled') return o;
          const nowIso = new Date().toISOString();
          nextId += 1;
          cancelledTarget = o;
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
      const target = cancelledTarget as Order | null;
      if (target?.customer_phone) {
        await loyaltyService.reverseOrderLoyalty({
          phone: target.customer_phone,
          orderId: target.id,
          orderNo: target.order_no,
          reason: reason.trim(),
          staffUser,
        });
      }
      const changedOrder = loadMockDb().orders.find((o) => o.id === orderId);
      if (changedOrder) emitMockOrderEvent(changedOrder);
      return;
    }

    const beforeCancel = await this.getById(orderId);
    const { error } = await client.rpc('cancel_order', {
      p_order_id: orderId,
      p_reason: reason.trim(),
    });
    if (error) throw new Error(error.message);
    if (beforeCancel?.customer_phone) {
      await loyaltyService.reverseOrderLoyalty({
        phone: beforeCancel.customer_phone,
        orderId: beforeCancel.id,
        orderNo: beforeCancel.order_no,
        reason: reason.trim(),
        staffUser,
      });
    }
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
      let voidedTarget: Order | null = null;
      updateMockDb((db) => {
        let nextId = db.nextId;
        const orders = db.orders.map((o) => {
          if (o.id !== orderId) return o;
          if (o.status === 'cancelled') return o;
          const nowIso = new Date().toISOString();
          nextId += 1;
          voidedTarget = o;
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
      const vTarget = voidedTarget as Order | null;
      if (vTarget?.customer_phone) {
        await loyaltyService.reverseOrderLoyalty({
          phone: vTarget.customer_phone,
          orderId: vTarget.id,
          orderNo: vTarget.order_no,
          reason: cleanReason,
          staffUser,
        });
      }
      const changedOrder = loadMockDb().orders.find((o) => o.id === orderId);
      if (changedOrder) emitMockOrderEvent(changedOrder);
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

    if (before?.customer_phone) {
      await loyaltyService.reverseOrderLoyalty({
        phone: before.customer_phone,
        orderId: before.id,
        orderNo: before.order_no,
        reason: cleanReason,
        staffUser,
      });
    }
  },

  async setTestFlag(orderId: string, markAsTest: boolean): Promise<Order> {
    const client = await getReadySupabase();
    if (!client) {
      let updated!: Order;
      updateMockDb((db) => {
        const orders = db.orders.map((o) => {
          if (o.id !== orderId) return o;
          updated = {
            ...o,
            is_test: markAsTest,
            note: applyTestTagToNote(o.note, markAsTest),
            updated_at: new Date().toISOString(),
          };
          return updated;
        });
        return { ...db, orders };
      });
      if (!updated) throw new Error('Order nahi mila.');
      return updated;
    }

    const existing = await this.getById(orderId);
    if (!existing) throw new Error('Order nahi mila.');
    const nextNote = applyTestTagToNote(existing.note, markAsTest);
    const nowIso = new Date().toISOString();

    // Update note + is_test if column exists (migration 006); fall back cleanly to note tag only
    const { error: colErr } = await client
      .from('orders')
      .update({ note: nextNote, is_test: markAsTest, updated_at: nowIso })
      .eq('id', orderId);

    if (colErr) {
      const msg = (colErr.message || '').toLowerCase();
      if (colErr.code === '42703' || msg.includes('is_test') || msg.includes('column')) {
        const { error: noteErr } = await client
          .from('orders')
          .update({ note: nextNote, updated_at: nowIso })
          .eq('id', orderId);
        if (noteErr) throw new Error(noteErr.message);
      } else {
        throw new Error(colErr.message);
      }
    }

    const reloaded = await this.getById(orderId);
    return reloaded ?? { ...existing, note: nextNote, is_test: markAsTest, updated_at: nowIso };
  },
};
