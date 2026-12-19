import {
  DEFAULT_LOYALTY_CONFIG,
  buildAccountsFromOrders,
  calculateMaxRedeemablePoints,
  calculatePointsEarned,
  calculateRedemptionDiscountRs,
  getLoyaltyTier,
  normalizeLoyaltyConfig,
  type LoyaltyAccount,
  type LoyaltyConfig,
  type LoyaltyLookupResult,
  type LoyaltyTransaction,
} from '../lib/loyalty';
import { getReadySupabase } from '../lib/supabaseClient';
import { isValidPkMobile, normalizePkPhone } from '../lib/validators';
import type { Order } from '../types/db';
import { loadMockDb } from './mockStore';

const LOYALTY_STORAGE_KEY = 'cafe_qasim_loyalty_v1';

interface LocalLoyaltyState {
  config: LoyaltyConfig;
  accounts: Record<string, LoyaltyAccount>;
  transactions: LoyaltyTransaction[];
  bootstrappedFromOrders: boolean;
}

function isMissingLoyaltyBackendError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  const code = (err.code || '').toUpperCase();
  const msg = (err.message || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    code === '42P01' ||
    code === '42883' ||
    msg.includes('could not find the table') ||
    msg.includes('could not find the function') ||
    msg.includes('does not exist')
  );
}

function readLocalState(): LocalLoyaltyState {
  try {
    const raw = window.localStorage.getItem(LOYALTY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalLoyaltyState>;
      if (parsed && typeof parsed === 'object') {
        return {
          config: normalizeLoyaltyConfig(parsed.config),
          accounts: parsed.accounts && typeof parsed.accounts === 'object' ? parsed.accounts : {},
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
          bootstrappedFromOrders: Boolean(parsed.bootstrappedFromOrders),
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  // Bootstrap once from existing completed/delivered mock orders that already have valid PK phones
  const initialConfig = { ...DEFAULT_LOYALTY_CONFIG };
  const accounts: Record<string, LoyaltyAccount> = {};
  let transactions: LoyaltyTransaction[] = [];
  try {
    const db = loadMockDb();
    const built = buildAccountsFromOrders(db.orders as Order[], initialConfig);
    for (const acc of built.accounts) {
      accounts[acc.phone] = acc;
    }
    transactions = built.transactions;
  } catch {
    // ignore
  }

  const fresh: LocalLoyaltyState = {
    config: initialConfig,
    accounts,
    transactions,
    bootstrappedFromOrders: true,
  };
  writeLocalState(fresh);
  return fresh;
}

function writeLocalState(state: LocalLoyaltyState): void {
  try {
    window.localStorage.setItem(LOYALTY_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function buildLookupResult(params: {
  account: LoyaltyAccount | null;
  transactions: LoyaltyTransaction[];
  config: LoyaltyConfig;
  subtotalForRedeem?: number;
}): LoyaltyLookupResult {
  const { account, transactions, config, subtotalForRedeem = 0 } = params;
  const balance = account?.points_balance ?? 0;
  const redeemable =
    subtotalForRedeem > 0
      ? calculateMaxRedeemablePoints({ balance, subtotal: subtotalForRedeem, config })
      : balance >= config.loyalty_min_redeem_points
        ? balance
        : 0;
  return {
    account,
    transactions,
    config,
    redeemable_points: redeemable,
    max_discount_rs: calculateRedemptionDiscountRs(redeemable, config),
    balance_value_rs: calculateRedemptionDiscountRs(balance, config),
    tier: getLoyaltyTier(account?.lifetime_earned ?? 0),
  };
}

function genTxId(): string {
  return `ltx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function toDbUuid(id?: string | null): string | null {
  return id && UUID_RE.test(id) ? id : null;
}

let cachedRemoteStorage: 'supabase' | 'local' | null = null;
let cachedRemoteStorageAt = 0;
let cachedConfig: { config: LoyaltyConfig; hasColumns: boolean; at: number } | null = null;
const NEGATIVE_CACHE_TTL_MS = 30_000;
const CONFIG_CACHE_TTL_MS = 60_000;

export function resetLoyaltyCache(): void {
  cachedRemoteStorage = null;
  cachedRemoteStorageAt = 0;
  cachedConfig = null;
}

async function fetchSettingsLoyaltyState(): Promise<{ config: LoyaltyConfig; hasColumns: boolean }> {
  const now = Date.now();
  if (cachedConfig && now - cachedConfig.at < CONFIG_CACHE_TTL_MS) {
    return { config: cachedConfig.config, hasColumns: cachedConfig.hasColumns };
  }
  const client = await getReadySupabase();
  if (client) {
    const { data, error } = await client.from('settings').select('*').eq('id', 1).maybeSingle();
    if (!error && data && typeof data === 'object') {
      const hasColumns = 'loyalty_enabled' in (data as Record<string, unknown>);
      const config = hasColumns
        ? normalizeLoyaltyConfig(data as Partial<LoyaltyConfig>)
        : readLocalState().config;
      cachedConfig = { config, hasColumns, at: now };
      return { config, hasColumns };
    }
  }
  const config = readLocalState().config;
  cachedConfig = { config, hasColumns: false, at: now };
  return { config, hasColumns: false };
}

async function detectRemoteStorage(): Promise<'supabase' | 'local'> {
  const now = Date.now();
  if (cachedRemoteStorage === 'supabase') return 'supabase';
  if (cachedRemoteStorage === 'local' && now - cachedRemoteStorageAt < NEGATIVE_CACHE_TTL_MS) {
    return 'local';
  }
  const client = await getReadySupabase();
  if (!client) {
    cachedRemoteStorage = 'local';
    cachedRemoteStorageAt = now;
    return 'local';
  }

  // Probe the existing settings row (200 OK) first so missing migration 005 never emits 404 console errors
  const settingsState = await fetchSettingsLoyaltyState();
  if (!settingsState.hasColumns) {
    cachedRemoteStorage = 'local';
    cachedRemoteStorageAt = now;
    return 'local';
  }

  const { error } = await client.from('loyalty_accounts').select('phone').limit(1);
  if (error) {
    cachedRemoteStorage = 'local';
    cachedRemoteStorageAt = now;
    return 'local';
  }
  cachedRemoteStorage = 'supabase';
  cachedRemoteStorageAt = now;
  return 'supabase';
}

export const loyaltyService = {
  resetCache(): void {
    resetLoyaltyCache();
  },

  async getStorageMode(): Promise<'supabase' | 'local'> {
    return detectRemoteStorage();
  },

  async getConfig(): Promise<LoyaltyConfig> {
    const state = await fetchSettingsLoyaltyState();
    return state.config;
  },

  async updateConfig(patch: Partial<LoyaltyConfig>): Promise<{ config: LoyaltyConfig; storage: 'supabase' | 'local' }> {
    const nextConfig = normalizeLoyaltyConfig({ ...(await this.getConfig()), ...patch });

    // Always mirror locally so immediate UI & fallback stay consistent
    const state = readLocalState();
    state.config = nextConfig;
    writeLocalState(state);

    const client = await getReadySupabase();
    if (client) {
      const { error } = await client
        .from('settings')
        .update({
          loyalty_enabled: nextConfig.loyalty_enabled,
          loyalty_earn_per_rs: nextConfig.loyalty_earn_per_rs,
          loyalty_point_value_rs: nextConfig.loyalty_point_value_rs,
          loyalty_min_redeem_points: nextConfig.loyalty_min_redeem_points,
          loyalty_max_discount_pct: nextConfig.loyalty_max_discount_pct,
        })
        .eq('id', 1);

      if (!error) {
        cachedConfig = { config: nextConfig, hasColumns: true, at: Date.now() };
        cachedRemoteStorage = null;
        cachedRemoteStorageAt = 0;
        return { config: nextConfig, storage: 'supabase' };
      }
      if (!isMissingLoyaltyBackendError(error) && !/column .*loyalty_/i.test(error.message || '')) {
        throw new Error(error.message);
      }
    }
    cachedConfig = { config: nextConfig, hasColumns: false, at: Date.now() };

    return { config: nextConfig, storage: 'local' };
  },

  async lookupByPhone(phoneRaw: string, subtotalForRedeem?: number): Promise<LoyaltyLookupResult> {
    const config = await this.getConfig();
    const phone = normalizePkPhone(phoneRaw.trim());
    if (!isValidPkMobile(phone)) {
      return buildLookupResult({ account: null, transactions: [], config, subtotalForRedeem });
    }

    const client = await getReadySupabase();
    if (client && (await detectRemoteStorage()) === 'supabase') {
      const { data, error } = await client.rpc('lookup_loyalty_by_phone', { p_phone: phone });
      if (!error && data && typeof data === 'object') {
        const payload = data as { account?: LoyaltyAccount | null; transactions?: LoyaltyTransaction[] };
        return buildLookupResult({
          account: payload.account ?? null,
          transactions: Array.isArray(payload.transactions) ? payload.transactions : [],
          config,
          subtotalForRedeem,
        });
      }
      // If RPC missing or error, seamlessly check local fallback
    }

    const state = readLocalState();
    const account = state.accounts[phone] ?? null;
    const transactions = state.transactions
      .filter((t) => t.phone === phone)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 15);

    return buildLookupResult({ account, transactions, config, subtotalForRedeem });
  },

  async listAccounts(search?: string): Promise<{
    accounts: LoyaltyAccount[];
    config: LoyaltyConfig;
    storage: 'supabase' | 'local';
  }> {
    const config = await this.getConfig();
    const q = search?.trim().toLowerCase() ?? '';
    const client = await getReadySupabase();

    if (client && (await detectRemoteStorage()) === 'supabase') {
      let query = client
        .from('loyalty_accounts')
        .select('*')
        .order('points_balance', { ascending: false })
        .limit(200);
      if (q) {
        query = query.or(`phone.ilike.%${q}%,customer_name.ilike.%${q}%`);
      }
      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return {
          accounts: data as LoyaltyAccount[],
          config,
          storage: 'supabase',
        };
      }
      if (error && !isMissingLoyaltyBackendError(error)) {
        throw new Error(error.message);
      }
    }

    const state = readLocalState();
    let list = Object.values(state.accounts);
    if (q) {
      list = list.filter(
        (a) =>
          a.phone.toLowerCase().includes(q) ||
          (a.customer_name ?? '').toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => b.points_balance - a.points_balance || b.total_spent - a.total_spent);
    return {
      accounts: list,
      config,
      storage: 'local',
    };
  },

  async listTransactions(phone?: string, limit = 50): Promise<LoyaltyTransaction[]> {
    const normalized = phone ? normalizePkPhone(phone.trim()) : undefined;
    const client = await getReadySupabase();
    if (client && (await detectRemoteStorage()) === 'supabase') {
      let query = client
        .from('loyalty_transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limit);
      if (normalized) {
        query = query.eq('phone', normalized);
      }
      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        return data as LoyaltyTransaction[];
      }
    }

    const state = readLocalState();
    return state.transactions
      .filter((t) => (!normalized ? true : t.phone === normalized))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, limit);
  },

  async adjustPoints(params: {
    phone: string;
    delta: number;
    reason: string;
    customerName?: string;
    staffUser?: { id: string; full_name: string };
  }): Promise<LoyaltyAccount> {
    const phone = normalizePkPhone(params.phone.trim());
    if (!isValidPkMobile(phone)) {
      throw new Error('Asal Pakistani mobile number likhein (03xx xxxxxxx).');
    }
    const delta = Math.round(Number(params.delta) || 0);
    if (delta === 0) {
      throw new Error('Points tabdeeli 0 nahi ho sakti.');
    }
    const reason = params.reason.trim();
    if (!reason) {
      throw new Error('Points tabdeel karne ki wajah likhna zaroori hai.');
    }

    const nowIso = new Date().toISOString();
    const client = await getReadySupabase();

    if (client) {
      const storage = await detectRemoteStorage();
      if (storage === 'supabase') {
        const { data: existing } = await client
          .from('loyalty_accounts')
          .select('*')
          .eq('phone', phone)
          .maybeSingle();

        const cur = (existing as LoyaltyAccount | null) ?? {
          phone,
          customer_name: params.customerName?.trim() || null,
          points_balance: 0,
          lifetime_earned: 0,
          lifetime_redeemed: 0,
          orders_count: 0,
          total_spent: 0,
          created_at: nowIso,
          updated_at: nowIso,
        };

        const nextBalance = cur.points_balance + delta;
        if (nextBalance < 0) {
          throw new Error(`Itne points maujood nahi hain (current: ${cur.points_balance} pts).`);
        }

        const updated: LoyaltyAccount = {
          ...cur,
          customer_name: params.customerName?.trim() || cur.customer_name,
          points_balance: nextBalance,
          lifetime_earned: delta > 0 ? cur.lifetime_earned + delta : cur.lifetime_earned,
          lifetime_redeemed: delta < 0 ? cur.lifetime_redeemed + Math.abs(delta) : cur.lifetime_redeemed,
          updated_at: nowIso,
        };

        const { error: upsertErr } = await client
          .from('loyalty_accounts')
          .upsert(updated, { onConflict: 'phone' });
        if (upsertErr) throw new Error(upsertErr.message);

        const { error: txErr } = await client.from('loyalty_transactions').insert({
          phone,
          order_id: null,
          order_no: null,
          tx_type: 'adjust',
          points: delta,
          amount_rs: 0,
          note: `${reason}${params.staffUser?.full_name ? ` — ${params.staffUser.full_name}` : ''}`,
          created_by: params.staffUser?.id ?? null,
        });
        if (txErr) throw new Error(txErr.message);

        return updated;
      }
    }

    const state = readLocalState();
    const cur: LoyaltyAccount = state.accounts[phone] ?? {
      phone,
      customer_name: params.customerName?.trim() || null,
      points_balance: 0,
      lifetime_earned: 0,
      lifetime_redeemed: 0,
      orders_count: 0,
      total_spent: 0,
      created_at: nowIso,
      updated_at: nowIso,
    };

    const nextBalance = cur.points_balance + delta;
    if (nextBalance < 0) {
      throw new Error(`Itne points maujood nahi hain (current: ${cur.points_balance} pts).`);
    }

    const updated: LoyaltyAccount = {
      ...cur,
      customer_name: params.customerName?.trim() || cur.customer_name,
      points_balance: nextBalance,
      lifetime_earned: delta > 0 ? cur.lifetime_earned + delta : cur.lifetime_earned,
      lifetime_redeemed: delta < 0 ? cur.lifetime_redeemed + Math.abs(delta) : cur.lifetime_redeemed,
      updated_at: nowIso,
    };

    state.accounts[phone] = updated;
    state.transactions.unshift({
      id: genTxId(),
      phone,
      order_id: null,
      order_no: null,
      tx_type: 'adjust',
      points: delta,
      amount_rs: 0,
      note: `${reason}${params.staffUser?.full_name ? ` — ${params.staffUser.full_name}` : ''}`,
      created_by: params.staffUser?.id ?? null,
      created_at: nowIso,
    });
    writeLocalState(state);
    return updated;
  },

  async recordOrderRedemption(params: {
    phone: string;
    customerName?: string | null;
    orderId: string;
    orderNo: number;
    pointsRedeemed: number;
    discountRs: number;
  }): Promise<void> {
    const pts = Math.max(0, Math.floor(params.pointsRedeemed));
    if (pts <= 0) return;
    const phone = normalizePkPhone(params.phone.trim());
    if (!isValidPkMobile(phone)) return;

    const nowIso = new Date().toISOString();
    const client = await getReadySupabase();
    if (client && (await detectRemoteStorage()) === 'supabase') {
      // Preferred path: narrow SECURITY DEFINER RPC so anonymous online checkout works safely under RLS
      const { error: rpcErr } = await client.rpc('redeem_loyalty_for_order', {
        p_phone: phone,
        p_order_no: params.orderNo,
        p_points: pts,
        p_discount_rs: Math.max(0, Math.round(params.discountRs)),
        p_customer_name: params.customerName?.trim() || null,
      });
      if (!rpcErr) return;
      if (!isMissingLoyaltyBackendError(rpcErr)) {
        return;
      }

      // Fallback only if migration 005 RPC is absent (e.g., authenticated admin counter call)
      const dbOrderId = toDbUuid(params.orderId);
      let dupFound = false;
      if (dbOrderId) {
        const { data: dup } = await client
          .from('loyalty_transactions')
          .select('id')
          .eq('order_id', dbOrderId)
          .eq('tx_type', 'redeem')
          .maybeSingle();
        dupFound = Boolean(dup);
      } else if (params.orderNo) {
        const { data: dup } = await client
          .from('loyalty_transactions')
          .select('id')
          .eq('order_no', params.orderNo)
          .eq('tx_type', 'redeem')
          .maybeSingle();
        dupFound = Boolean(dup);
      }
      if (dupFound) return;

      const { data: existing } = await client
        .from('loyalty_accounts')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();
      if (!existing) return;

      const acc = existing as LoyaltyAccount;
      const deducted = Math.min(acc.points_balance, pts);
      if (deducted <= 0) return;

      await client
        .from('loyalty_accounts')
        .update({
          points_balance: acc.points_balance - deducted,
          lifetime_redeemed: acc.lifetime_redeemed + deducted,
          updated_at: nowIso,
        })
        .eq('phone', phone);

      await client.from('loyalty_transactions').insert({
        phone,
        order_id: dbOrderId,
        order_no: params.orderNo,
        tx_type: 'redeem',
        points: -deducted,
        amount_rs: Math.max(0, Math.round(params.discountRs)),
        note: `Order #${params.orderNo} par discount redeem hua`,
      });
      return;
    }

    const state = readLocalState();
    const already = state.transactions.some(
      (t) => t.order_id === params.orderId && t.tx_type === 'redeem'
    );
    if (already) return;

    const acc = state.accounts[phone];
    if (!acc) return;
    const deducted = Math.min(acc.points_balance, pts);
    if (deducted <= 0) return;

    state.accounts[phone] = {
      ...acc,
      customer_name: params.customerName?.trim() || acc.customer_name,
      points_balance: acc.points_balance - deducted,
      lifetime_redeemed: acc.lifetime_redeemed + deducted,
      updated_at: nowIso,
    };
    state.transactions.unshift({
      id: genTxId(),
      phone,
      order_id: params.orderId,
      order_no: params.orderNo,
      tx_type: 'redeem',
      points: -deducted,
      amount_rs: Math.max(0, Math.round(params.discountRs)),
      note: `Order #${params.orderNo} par discount redeem hua`,
      created_by: null,
      created_at: nowIso,
    });
    writeLocalState(state);
  },

  async recordOrderEarned(params: {
    phone: string;
    customerName?: string | null;
    orderId: string;
    orderNo: number;
    eligibleAmountRs: number;
    orderTotalRs: number;
  }): Promise<number> {
    const config = await this.getConfig();
    if (!config.loyalty_enabled) return 0;

    const phone = normalizePkPhone(params.phone.trim());
    if (!isValidPkMobile(phone)) return 0;

    const earned = calculatePointsEarned(params.eligibleAmountRs, config);
    const nowIso = new Date().toISOString();
    const client = await getReadySupabase();

    if (client && (await detectRemoteStorage()) === 'supabase') {
      const dbOrderId = toDbUuid(params.orderId);
      let dupFound = false;
      if (dbOrderId) {
        const { data: dup } = await client
          .from('loyalty_transactions')
          .select('id')
          .eq('order_id', dbOrderId)
          .eq('tx_type', 'earn')
          .maybeSingle();
        dupFound = Boolean(dup);
      } else if (params.orderNo) {
        const { data: dup } = await client
          .from('loyalty_transactions')
          .select('id')
          .eq('order_no', params.orderNo)
          .eq('tx_type', 'earn')
          .maybeSingle();
        dupFound = Boolean(dup);
      }
      if (dupFound) return 0;

      const { data: existing } = await client
        .from('loyalty_accounts')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();

      const cur: LoyaltyAccount = (existing as LoyaltyAccount | null) ?? {
        phone,
        customer_name: params.customerName?.trim() || null,
        points_balance: 0,
        lifetime_earned: 0,
        lifetime_redeemed: 0,
        orders_count: 0,
        total_spent: 0,
        created_at: nowIso,
        updated_at: nowIso,
      };

      await client.from('loyalty_accounts').upsert(
        {
          ...cur,
          customer_name: params.customerName?.trim() || cur.customer_name,
          points_balance: cur.points_balance + earned,
          lifetime_earned: cur.lifetime_earned + earned,
          orders_count: cur.orders_count + 1,
          total_spent: cur.total_spent + Math.max(0, Math.round(params.orderTotalRs)),
          updated_at: nowIso,
        },
        { onConflict: 'phone' }
      );

      if (earned > 0) {
        await client.from('loyalty_transactions').insert({
          phone,
          order_id: dbOrderId,
          order_no: params.orderNo,
          tx_type: 'earn',
          points: earned,
          amount_rs: Math.max(0, Math.round(params.eligibleAmountRs)),
          note: `Order #${params.orderNo} completed`,
        });
      }
      return earned;
    }

    const state = readLocalState();
    const already = state.transactions.some(
      (t) => t.order_id === params.orderId && t.tx_type === 'earn'
    );
    if (already) return 0;

    const cur: LoyaltyAccount = state.accounts[phone] ?? {
      phone,
      customer_name: params.customerName?.trim() || null,
      points_balance: 0,
      lifetime_earned: 0,
      lifetime_redeemed: 0,
      orders_count: 0,
      total_spent: 0,
      created_at: nowIso,
      updated_at: nowIso,
    };

    state.accounts[phone] = {
      ...cur,
      customer_name: params.customerName?.trim() || cur.customer_name,
      points_balance: cur.points_balance + earned,
      lifetime_earned: cur.lifetime_earned + earned,
      orders_count: cur.orders_count + 1,
      total_spent: cur.total_spent + Math.max(0, Math.round(params.orderTotalRs)),
      updated_at: nowIso,
    };

    if (earned > 0) {
      state.transactions.unshift({
        id: genTxId(),
        phone,
        order_id: params.orderId,
        order_no: params.orderNo,
        tx_type: 'earn',
        points: earned,
        amount_rs: Math.max(0, Math.round(params.eligibleAmountRs)),
        note: `Order #${params.orderNo} completed`,
        created_by: null,
        created_at: nowIso,
      });
    }
    writeLocalState(state);
    return earned;
  },

  async reverseOrderLoyalty(params: {
    phone: string;
    orderId: string;
    orderNo: number;
    reason: string;
    staffUser?: { id: string; full_name: string };
  }): Promise<void> {
    const phone = normalizePkPhone(params.phone.trim());
    if (!isValidPkMobile(phone)) return;

    const nowIso = new Date().toISOString();
    const client = await getReadySupabase();

    if (client && (await detectRemoteStorage()) === 'supabase') {
      const dbOrderId = toDbUuid(params.orderId);
      const { data: dup } = dbOrderId
        ? await client
            .from('loyalty_transactions')
            .select('id')
            .eq('order_id', dbOrderId)
            .eq('tx_type', 'void_reversal')
            .maybeSingle()
        : await client
            .from('loyalty_transactions')
            .select('id')
            .eq('order_no', params.orderNo)
            .eq('tx_type', 'void_reversal')
            .maybeSingle();
      if (dup) return;

      const { data: txs } = dbOrderId
        ? await client.from('loyalty_transactions').select('*').eq('order_id', dbOrderId)
        : await client.from('loyalty_transactions').select('*').eq('order_no', params.orderNo);
      const orderTxs = (txs ?? []) as LoyaltyTransaction[];
      if (orderTxs.length === 0) return;

      const netDelta = -orderTxs.reduce((s, t) => s + (Number(t.points) || 0), 0);
      if (netDelta === 0) return;

      const { data: existing } = await client
        .from('loyalty_accounts')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();
      if (!existing) return;

      const acc = existing as LoyaltyAccount;
      const nextBalance = Math.max(0, acc.points_balance + netDelta);
      await client
        .from('loyalty_accounts')
        .update({ points_balance: nextBalance, updated_at: nowIso })
        .eq('phone', phone);

      await client.from('loyalty_transactions').insert({
        phone,
        order_id: dbOrderId,
        order_no: params.orderNo,
        tx_type: 'void_reversal',
        points: netDelta,
        amount_rs: 0,
        note: `Reversal #${params.orderNo}: ${params.reason}`,
        created_by: params.staffUser?.id ?? null,
      });
      return;
    }

    const state = readLocalState();
    const already = state.transactions.some(
      (t) => t.order_id === params.orderId && t.tx_type === 'void_reversal'
    );
    if (already) return;

    const orderTxs = state.transactions.filter((t) => t.order_id === params.orderId);
    if (orderTxs.length === 0) return;

    const netDelta = -orderTxs.reduce((s, t) => s + (Number(t.points) || 0), 0);
    if (netDelta === 0) return;

    const acc = state.accounts[phone];
    if (!acc) return;

    state.accounts[phone] = {
      ...acc,
      points_balance: Math.max(0, acc.points_balance + netDelta),
      updated_at: nowIso,
    };
    state.transactions.unshift({
      id: genTxId(),
      phone,
      order_id: params.orderId,
      order_no: params.orderNo,
      tx_type: 'void_reversal',
      points: netDelta,
      amount_rs: 0,
      note: `Reversal #${params.orderNo}: ${params.reason}`,
      created_by: params.staffUser?.id ?? null,
      created_at: nowIso,
    });
    writeLocalState(state);
  },
};
