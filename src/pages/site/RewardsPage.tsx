import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Award, Gift, History, Search, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { CartDrawer } from '../../components/site/CartDrawer';
import { FloatingCartButton } from '../../components/site/FloatingCartButton';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { SEED_SETTINGS } from '../../data/seedData';
import { useSettings } from '../../hooks/useMenu';
import { formatPktDateTime, formatRs } from '../../lib/format';
import { DEFAULT_LOYALTY_CONFIG, type LoyaltyConfig, type LoyaltyLookupResult } from '../../lib/loyalty';
import { isValidPkMobile } from '../../lib/validators';
import { loyaltyService } from '../../services/loyaltyService';

export default function RewardsPage() {
  const [searchParams] = useSearchParams();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  const [cartOpen, setCartOpen] = useState(false);
  const [phone, setPhone] = useState(searchParams.get('phone') ?? '');
  const [config, setConfig] = useState<LoyaltyConfig>(DEFAULT_LOYALTY_CONFIG);
  const [result, setResult] = useState<LoyaltyLookupResult | null>(null);
  const [searchedPhone, setSearchedPhone] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Loyalty Rewards — Cafe Qasim';
  }, []);

  useEffect(() => {
    void loyaltyService.getConfig().then(setConfig).catch(() => {});
  }, []);

  const runLookup = useCallback(async (rawPhone: string) => {
    const clean = rawPhone.trim();
    if (!isValidPkMobile(clean)) {
      setError('Asal Pakistani mobile number likhein (03xx xxxxxxx).');
      setResult(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await loyaltyService.lookupByPhone(clean);
      setResult(data);
      setConfig(data.config);
      setSearchedPhone(clean);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Points check karne mein masla aaya.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const qp = searchParams.get('phone');
    if (qp && isValidPkMobile(qp)) {
      setPhone(qp);
      void runLookup(qp);
    }
  }, [searchParams, runLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLookup(phone);
  };

  const balance = result?.account?.points_balance ?? 0;
  const minRedeem = config.loyalty_min_redeem_points;
  const canRedeem = balance >= minRedeem && config.loyalty_enabled;
  const progressToRedeem = Math.min(100, Math.round((balance / Math.max(1, minRedeem)) * 100));
  const pointsShort = Math.max(0, minRedeem - balance);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-12 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} />

      <main className="max-w-[780px] mx-auto px-4 pt-6">
        <Link
          to="/menu"
          className="inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)] mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Menu par Wapas Jayein
        </Link>

        <div className="flex items-center gap-3 mb-1">
          <div className="w-11 h-11 rounded-2xl bg-[#f97316]/15 text-[var(--accent-strong)] flex items-center justify-center shrink-0">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
              Loyalty <span className="text-[var(--accent-light)]">Rewards</span>{' '}
              <span className="text-base sm:text-lg font-extrabold text-[var(--muted)]">— {settings.cafe_name}</span>
            </h1>
            <p className="text-[var(--muted)] text-sm">
              Apne mobile number se points kamayein aur agle order par cash discount paayein.
            </p>
          </div>
        </div>

        {/* How It Works */}
        <section className="grid sm:grid-cols-3 gap-3 mt-5">
          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] text-[var(--accent-strong)] flex items-center justify-center mb-2">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div className="text-sm font-black text-[var(--text)]">1. Order Karein</div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Har <b className="text-[var(--text)]">{formatRs(config.loyalty_earn_per_rs)}</b> ke completed order par{' '}
              <b className="text-[var(--price)]">1 Point</b> milta hai.
            </p>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] text-[var(--accent-strong)] flex items-center justify-center mb-2">
              <Star className="w-4 h-4" />
            </div>
            <div className="text-sm font-black text-[var(--text)]">2. Points Jama Karein</div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Har <b className="text-[var(--text)]">1 Point = {formatRs(config.loyalty_point_value_rs)}</b> discount.
              Kam az kam {minRedeem} pts = {formatRs(minRedeem * config.loyalty_point_value_rs)} off.
            </p>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4">
            <div className="w-9 h-9 rounded-xl bg-[var(--surface-2)] text-[var(--success)] flex items-center justify-center mb-2">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-sm font-black text-[var(--text)]">3. Discount Redeem Karein</div>
            <p className="text-xs text-[var(--muted)] mt-1">
              Checkout par wohi mobile number daalein aur max {config.loyalty_max_discount_pct}% tak bill kam karwayein.
            </p>
          </div>
        </section>

        {!config.loyalty_enabled && (
          <div className="mt-5 bg-[var(--warning-soft)] border border-[var(--warning-border)] rounded-2xl p-4 text-sm font-bold text-[var(--warning-text)]">
            Rewards program filhal temporarily band hai. Jald wapas chalu kiya jayega.
          </div>
        )}

        {/* Phone Lookup Form */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-3.5"
        >
          <label htmlFor="rewards-phone" className="block text-sm font-bold text-[var(--soft)]">
            Apna Mobile Number Check Karein (03xx xxxxxxx)
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="rewards-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03xx xxxxxxx"
              className="flex-1 px-4 py-3 rounded-[14px] bg-[var(--input-bg)] border-2 border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] placeholder-[var(--placeholder)] text-base outline-none tabular-nums"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black px-6 py-3 rounded-[14px] text-sm cursor-pointer whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Checking...' : 'Points Check Karein'}</span>
            </button>
          </div>
          {error && <p className="text-xs font-bold text-[var(--danger-text)]">{error}</p>}
        </form>

        {/* Lookup Result */}
        {result && searchedPhone && (
          <div className="mt-5 space-y-4">
            <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--surface-2)] text-[var(--accent-strong)] border border-[var(--border)] mb-2">
                    <Award className="w-3.5 h-3.5" />
                    <span>{result.tier.name} Tier</span>
                  </div>
                  <div className="text-xs text-[var(--muted)] font-bold tabular-nums">
                    {result.account?.customer_name ? `${result.account.customer_name} • ` : ''}
                    {result.account?.phone || searchedPhone}
                  </div>
                  <div className="mt-2 flex items-baseline gap-2.5 tabular-nums">
                    <span className="font-display text-4xl font-black text-[var(--price)]">{balance}</span>
                    <span className="text-sm font-black text-[var(--muted)]">Points</span>
                  </div>
                  <p className="text-sm font-bold text-[var(--soft)] mt-1 tabular-nums">
                    Value: <span className="text-[var(--success-text)]">{formatRs(result.balance_value_rs)}</span> discount
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-center tabular-nums">
                  <div className="rounded-xl bg-[var(--citem-bg)] border border-[var(--border)] px-4 py-2.5">
                    <div className="text-[11px] font-bold text-[var(--muted)]">Lifetime Earned</div>
                    <div className="text-lg font-black text-[var(--text)]">{result.account?.lifetime_earned ?? 0}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--citem-bg)] border border-[var(--border)] px-4 py-2.5">
                    <div className="text-[11px] font-bold text-[var(--muted)]">Redeemed</div>
                    <div className="text-lg font-black text-[var(--text)]">{result.account?.lifetime_redeemed ?? 0}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--citem-bg)] border border-[var(--border)] px-4 py-2.5">
                    <div className="text-[11px] font-bold text-[var(--muted)]">Orders</div>
                    <div className="text-lg font-black text-[var(--text)]">{result.account?.orders_count ?? 0}</div>
                  </div>
                  <div className="rounded-xl bg-[var(--citem-bg)] border border-[var(--border)] px-4 py-2.5">
                    <div className="text-[11px] font-bold text-[var(--muted)]">Total Spent</div>
                    <div className="text-base font-black text-[var(--price)]">
                      {formatRs(result.account?.total_spent ?? 0)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Redemption Progress Bar */}
              <div className="mt-5 pt-4 border-t border-[var(--border)]">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5 tabular-nums">
                  {canRedeem ? (
                    <span className="text-[var(--success-text)]">
                      Checkout par {formatRs(result.balance_value_rs)} tak discount redeem karne ke liye tayyar!
                    </span>
                  ) : (
                    <span className="text-[var(--warning-text)]">
                      Reward unlock karne ke liye mazeed {pointsShort} pts chahiye (min {minRedeem} pts)
                    </span>
                  )}
                  <span className="text-[var(--muted)]">{progressToRedeem}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[var(--skeleton-bg)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-transform duration-300 origin-left ${
                      canRedeem ? 'bg-[var(--success)]' : 'bg-[var(--accent-strong)]'
                    }`}
                    style={{ transform: `scaleX(${progressToRedeem / 100})` }}
                  />
                </div>
                {result.tier.nextName && result.tier.nextAt && (
                  <p className="text-[11px] text-[var(--muted)] mt-2 tabular-nums">
                    Agla Tier ({result.tier.nextName}): {Math.max(0, result.tier.nextAt - (result.account?.lifetime_earned ?? 0))} lifetime pts baqi.
                  </p>
                )}
              </div>

              <div className="mt-4">
                <Link
                  to="/menu"
                  className="min-h-[44px] inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-5 py-2.5 rounded-full"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>{canRedeem ? 'Order Karein & Points Use Karein' : 'Order Karein & Points Kamayein'}</span>
                </Link>
              </div>
            </div>

            {/* Transaction History */}
            <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <History className="w-4 h-4 text-[var(--accent-strong)]" />
                <h2 className="text-base font-black text-[var(--text)]">Points History</h2>
              </div>

              {result.transactions.length === 0 ? (
                <p className="text-sm text-[var(--muted)] py-4 text-center">
                  Abhi is number par koi points history nahi hai. Pehla order complete hote hi points jama ho jayenge.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)] text-sm tabular-nums">
                  {result.transactions.map((tx) => {
                    const isPositive = tx.points > 0;
                    return (
                      <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--text)] truncate">
                            {tx.note || (tx.tx_type === 'earn' ? 'Points earned' : tx.tx_type === 'redeem' ? 'Points redeemed' : 'Points adjusted')}
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">{formatPktDateTime(tx.created_at)}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div
                            className={`font-black ${
                              isPositive ? 'text-[var(--success)]' : 'text-[var(--danger-text)]'
                            }`}
                          >
                            {isPositive ? `+${tx.points}` : tx.points} pts
                          </div>
                          {tx.tx_type === 'redeem' && tx.amount_rs > 0 && (
                            <div className="text-[11px] font-bold text-[var(--price)]">-{formatRs(tx.amount_rs)}</div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <SiteFooter settings={settings} />
      <FloatingCartButton onOpenCart={() => setCartOpen(true)} />
      <MobileBottomNav />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
