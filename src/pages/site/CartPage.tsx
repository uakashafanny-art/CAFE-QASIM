import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, RotateCcw, ShoppingBag, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { FoodImage } from '../../components/site/FoodImage';
import { MobileBottomNav } from '../../components/site/MobileBottomNav';
import { SiteFooter } from '../../components/site/SiteFooter';
import { TopBar } from '../../components/site/TopBar';
import { ActionProgressButton } from '../../components/ui/ActionProgressButton';
import { OdometerNumber } from '../../components/ui/OdometerNumber';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS, resolveDealImage, resolveMenuItemImage } from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import {
  buildWhatsAppOrderUrl,
  getChaiUpsellItems,
  loadLastOrder,
  resolveReorderItems,
  type SavedOrderEntry,
} from '../../lib/customerHelpers';
import { formatRs } from '../../lib/format';
import { prefersReducedMotion, useMagneticButton } from '../../lib/motion';
import { evaluateOrderCart } from '../../lib/orderRules';

export default function CartPage() {
  const { items, subtotal, addItem, setQty, removeItem, syncCatalog } = useCart();
  const { showToast } = useToast();
  const { data: menuData, isLoading: menuLoading } = useMenu();
  const { data: dealsData } = useDeals();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;
  const navigate = useNavigate();

  const [lastOrder, setLastOrder] = useState<SavedOrderEntry[]>([]);
  const [removingKeys, setRemovingKeys] = useState<Record<string, boolean>>({});
  const [swipeState, setSwipeState] = useState<{ key: string | null; x: number }>({
    key: null,
    x: 0,
  });
  const touchStartRef = useRef<{ key: string; x: number; y: number; swiping: boolean } | null>(null);
  const removeTimersRef = useRef<number[]>([]);
  const checkoutMagnetic = useMagneticButton<HTMLButtonElement>(4);

  useEffect(() => {
    document.title = `Aap Ka Cart — ${settings.cafe_name}`;
    setLastOrder(loadLastOrder());
    return () => {
      for (const t of removeTimersRef.current) {
        window.clearTimeout(t);
      }
      removeTimersRef.current = [];
    };
  }, [settings.cafe_name]);

  useEffect(() => {
    if (!menuLoading && menuData?.items && menuData.items.length > 0) {
      syncCatalog(menuData.items, dealsData ?? []);
    }
  }, [menuLoading, menuData?.items, dealsData, syncCatalog]);

  const triggerRemoveItem = (key: string) => {
    if (prefersReducedMotion()) {
      removeItem(key);
      return;
    }
    setRemovingKeys((prev) => ({ ...prev, [key]: true }));
    const tid = window.setTimeout(() => {
      removeItem(key);
      setRemovingKeys((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, 190);
    removeTimersRef.current.push(tid);
  };

  const cartItemIds = useMemo(
    () => new Set(items.filter((i) => i.type === 'item').map((i) => i.id)),
    [items]
  );

  const upsellItems = useMemo(
    () => getChaiUpsellItems(menuData?.items ?? [], cartItemIds, 3),
    [menuData?.items, cartItemIds]
  );

  const orderEval = evaluateOrderCart({
    subtotal,
    hasItems: items.length > 0,
    settings,
    orderType: 'delivery',
  });
  const {
    appliedDeliveryFee: deliveryFee,
    minOrder,
    remainingForMin: remaining,
    progressPct,
    belowMinOrder,
    total,
  } = orderEval;

  const waOrderUrl = buildWhatsAppOrderUrl({
    phone: settings.phone_1,
    cafeName: settings.cafe_name,
    items: items.map((i) => ({ name: i.name, qty: i.qty, rate: i.rate })),
    subtotal,
    deliveryFee,
    deliveryFeeLabel: orderEval.appliedDeliveryFeeLabel,
    total,
  });

  const handleReorderLast = () => {
    const liveItems = menuData?.items ?? [];
    const liveDeals = dealsData ?? [];
    const { toAdd, skippedCount } = resolveReorderItems(
      lastOrder,
      liveItems,
      liveDeals,
      resolveMenuItemImage,
      resolveDealImage
    );
    if (toAdd.length === 0) {
      showToast('Pichle order ke items abhi khatam ya unavailable hain.', 'error');
      return;
    }
    for (const p of toAdd) {
      addItem(
        {
          type: p.type,
          id: p.id,
          name: p.name,
          rate: p.rate,
          image_url: p.image_url,
        },
        p.qty
      );
    }
    if (skippedCount > 0) {
      showToast(
        `${toAdd.length} item(s) cart mein aa gaye (${skippedCount} khatam hone par skip).`,
        'info'
      );
    } else {
      showToast('Pichla order cart mein dobara add ho gaya!', 'success');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-24 sm:pb-16 transition-colors">
      <TopBar cafeName={settings.cafe_name} />

      <main className="max-w-[960px] mx-auto px-4 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Menu Dekhein</span>
          </Link>

          {lastOrder.length > 0 && (
            <button
              type="button"
              onClick={handleReorderLast}
              className="cq-btn-squash min-h-[40px] inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] hover:opacity-90 border border-[var(--accent)]/40 text-[var(--nav-text)] font-extrabold text-xs sm:text-sm px-3.5 py-1.5 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Pichla order dobara</span>
            </button>
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
          Aap Ka <span className="text-[var(--accent-light)]">Cart</span>
        </h1>
        <p className="text-[var(--muted)] text-xs sm:text-sm mt-1">
          Quantity badlein ya item hatayein, phir Cash on Delivery ya WhatsApp par order karein.
        </p>

        {items.length === 0 ? (
          <div className="mt-5 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-8 text-center">
            <ShoppingBag className="w-10 h-10 text-[var(--muted)] mx-auto mb-3 opacity-80" aria-hidden="true" />
            <p className="text-lg font-extrabold text-[var(--text)]">Cart khaali hai</p>
            <p className="text-sm text-[var(--muted)] mt-1">
              Menu ya Deals mein se pasandida items add karein.
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 mt-4">
              <Link
                to="/menu"
                className="min-h-[44px] inline-flex items-center justify-center bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-6 py-2.5 rounded-full"
              >
                Menu Dekhein
              </Link>
              <Link
                to="/deals"
                className="min-h-[44px] inline-flex items-center justify-center bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] font-extrabold text-sm px-6 py-2.5 rounded-full"
              >
                Deals Dekhein
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-5 gap-5 mt-5">
            <div className="md:col-span-3 space-y-3">
              {/* Minimum Order Progress Bar */}
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl px-4 py-3">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5 tabular-nums">
                  {belowMinOrder ? (
                    <span className="text-[var(--warning-text)]">
                      Minimum order {formatRs(minOrder)} hai, {formatRs(remaining)} aur add karein
                    </span>
                  ) : (
                    <span className="text-[var(--success-text)]">
                      Minimum order poora ho gaya!
                    </span>
                  )}
                  <span className="text-[var(--muted)]">{progressPct}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--skeleton-bg)] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-transform duration-300 origin-left ${
                      belowMinOrder ? 'bg-[var(--accent-strong)]' : 'bg-[var(--success)]'
                    }`}
                    style={{ transform: `scaleX(${progressPct / 100})` }}
                  />
                </div>
              </div>

              {/* Cart Items List */}
              <div className="space-y-2.5">
                {items.map((item) => {
                  const isRemoving = Boolean(removingKeys[item.key]);
                  const isSwiping = swipeState.key === item.key && swipeState.x < 0;
                  const swipeX = isSwiping ? swipeState.x : 0;
                  const revealRatio = Math.min(1, Math.abs(swipeX) / 85);

                  return (
                    <div
                      key={item.key}
                      className={`relative rounded-[16px] overflow-hidden ${
                        isRemoving ? 'cq-delete-collapse' : ''
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-[16px] flex items-center justify-end pr-4 pointer-events-none"
                        style={{ opacity: revealRatio }}
                      >
                        <span className="inline-flex items-center gap-1.5 text-[var(--danger-text)] font-black text-xs">
                          <Trash2 className="w-4 h-4" />
                          <span>Hatayein</span>
                        </span>
                      </div>

                      <div
                        onTouchStart={(e) => {
                          const t = e.touches[0];
                          if (!t) return;
                          touchStartRef.current = {
                            key: item.key,
                            x: t.clientX,
                            y: t.clientY,
                            swiping: false,
                          };
                        }}
                        onTouchMove={(e) => {
                          const start = touchStartRef.current;
                          const t = e.touches[0];
                          if (!start || !t || start.key !== item.key) return;
                          const dx = t.clientX - start.x;
                          const dy = t.clientY - start.y;
                          if (!start.swiping) {
                            if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2 && dx < 0) {
                              start.swiping = true;
                            } else if (Math.abs(dy) > 12) {
                              touchStartRef.current = null;
                              return;
                            }
                          }
                          if (start.swiping) {
                            const clamped = Math.max(-120, Math.min(0, dx));
                            setSwipeState({ key: item.key, x: clamped });
                          }
                        }}
                        onTouchEnd={() => {
                          const start = touchStartRef.current;
                          if (start?.swiping && swipeState.key === item.key && swipeState.x <= -85) {
                            triggerRemoveItem(item.key);
                          }
                          touchStartRef.current = null;
                          setSwipeState({ key: null, x: 0 });
                        }}
                        onTouchCancel={() => {
                          touchStartRef.current = null;
                          setSwipeState({ key: null, x: 0 });
                        }}
                        style={{
                          transform: isSwiping ? `translateX(${swipeX}px)` : undefined,
                          transition: isSwiping ? 'none' : 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                        className="relative bg-[var(--surface)] border border-[var(--border)] rounded-[16px] p-3 flex items-center gap-3"
                      >
                        <div className="w-[60px] h-[60px] rounded-[12px] overflow-hidden shrink-0">
                          <FoodImage
                            src={item.image_url}
                            alt={item.name}
                            width={60}
                            height={60}
                            className="w-[60px] h-[60px] object-cover block"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h2 className="text-[15px] font-bold text-[var(--text)] leading-snug line-clamp-2">
                            {item.name}
                          </h2>
                          <div className="text-[var(--price)] text-[13.5px] font-extrabold tabular-nums mt-0.5">
                            {formatRs(item.rate)} × {item.qty} = {formatRs(item.rate * item.qty)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => triggerRemoveItem(item.key)}
                            aria-label={`Remove ${item.name}`}
                            className="cq-btn-squash min-w-[38px] min-h-[44px] rounded-full text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer inline-flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              item.qty <= 1 ? triggerRemoveItem(item.key) : setQty(item.key, item.qty - 1)
                            }
                            aria-label={`Decrease ${item.name} quantity`}
                            className="cq-btn-squash min-w-[40px] min-h-[40px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-lg font-black cursor-pointer inline-flex items-center justify-center"
                          >
                            −
                          </button>
                          <b className="w-6 text-center text-sm font-black tabular-nums">{item.qty}</b>
                          <button
                            type="button"
                            onClick={() => setQty(item.key, item.qty + 1)}
                            aria-label={`Increase ${item.name} quantity`}
                            className="cq-btn-squash min-w-[40px] min-h-[40px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-lg font-black cursor-pointer inline-flex items-center justify-center"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Saath mein? — Chai & Drinks upsells */}
              {upsellItems.length > 0 && (
                <div className="pt-2">
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="text-[14px] font-black text-[var(--text)]">Saath mein?</h2>
                    <span className="text-[11px] font-bold text-[var(--muted)]">Chai &amp; Drinks</span>
                  </div>
                  <div className="grid sm:grid-cols-3 gap-2">
                    {upsellItems.map((drink) => (
                      <div
                        key={drink.id}
                        className="flex items-center gap-2.5 bg-[var(--surface)] border border-[var(--border)] rounded-[14px] p-2"
                      >
                        <div className="w-11 h-11 rounded-[10px] overflow-hidden shrink-0">
                          <FoodImage
                            src={resolveMenuItemImage(drink)}
                            alt={drink.name}
                            width={44}
                            height={44}
                            className="w-11 h-11 object-cover block"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-bold text-[var(--text)] truncate">
                            {drink.name}
                          </div>
                          <div className="text-[12px] font-black text-[var(--price)] tabular-nums">
                            {formatRs(drink.rate)}
                          </div>
                        </div>
                        <ActionProgressButton
                          onAction={() => {
                            addItem({
                              type: 'item',
                              id: drink.id,
                              name: drink.name,
                              rate: drink.rate,
                              image_url: resolveMenuItemImage(drink),
                            });
                            showToast(`${drink.name} cart mein add ho gaya`, 'success');
                          }}
                          ariaLabel={`Add ${drink.name} to cart`}
                          idleContent="+ Add"
                          className="min-h-[40px] px-3 rounded-[10px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs cursor-pointer shrink-0 whitespace-nowrap"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Summary & Checkout CTA Column */}
            <aside className="md:col-span-2">
              <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 space-y-3 md:sticky md:top-32">
                <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-[12px] px-3 py-2 text-xs text-[var(--soft)] space-y-0.5">
                  <div className="flex items-center justify-between gap-2 font-bold text-[var(--text)]">
                    <span>Delivery: {orderEval.deliveryAreaLabel}</span>
                    <span className="text-[var(--price)] whitespace-nowrap">{orderEval.deliveryTimeLabel}</span>
                  </div>
                  <div className="flex items-center justify-between text-[var(--muted)]">
                    <span>Min Order: {formatRs(minOrder)}</span>
                    <span>Fee: {orderEval.deliveryFeeLabel}</span>
                  </div>
                </div>

                <div className="border-t border-dashed border-[var(--dashed-border)] pt-3 space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between text-[var(--soft)]">
                    <span>Subtotal</span>
                    <OdometerNumber value={subtotal} prefix="Rs " />
                  </div>
                  <div className="flex justify-between text-[var(--soft)]">
                    <span>Delivery Fee</span>
                    <span>{orderEval.appliedDeliveryFeeLabel}</span>
                  </div>
                  <div className="flex justify-between text-[19px] font-black text-[var(--text)] pt-2">
                    <span>Total (COD)</span>
                    <span className="text-[var(--price)]">
                      <OdometerNumber value={total} prefix="Rs " />
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--muted)] leading-snug">
                    {orderEval.isDeliveryFreeOrConfirm
                      ? 'Delivery fee: Free / Confirm on Call (pickup ya table checkout par select karein).'
                      : `Final total mein ${formatRs(deliveryFee)} delivery fee shamil hai.`}
                  </p>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    ref={checkoutMagnetic.ref}
                    type="button"
                    disabled={belowMinOrder}
                    onPointerMove={checkoutMagnetic.onPointerMove}
                    onPointerLeave={checkoutMagnetic.onPointerLeave}
                    onClick={() => {
                      if (belowMinOrder) return;
                      navigate('/checkout');
                    }}
                    className="cq-btn-squash w-full min-h-[52px] bg-[var(--success)] hover:bg-[var(--success-hover)] disabled:opacity-50 text-[var(--success-fg)] font-black text-[15.5px] px-4 py-3.5 rounded-[15px] transition-[transform,background-color] duration-200 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {belowMinOrder ? (
                      `${formatRs(remaining)} Aur Add Karein (Min ${formatRs(minOrder)})`
                    ) : (
                      <span className="inline-flex items-center justify-center gap-1.5">
                        <span>Order Karein (COD) —</span>
                        <OdometerNumber value={total} prefix="Rs " />
                      </span>
                    )}
                  </button>

                  {belowMinOrder ? (
                    <button
                      type="button"
                      onClick={() => {
                        showToast(
                          `Minimum order ${formatRs(minOrder)} hai. ${formatRs(remaining)} aur add karein.`,
                          'error'
                        );
                      }}
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] opacity-55 border-2 border-[var(--border)] text-[var(--muted)] font-black text-[14.5px] px-4 py-3 rounded-[15px] cursor-not-allowed"
                      aria-disabled="true"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>WhatsApp Order (Min {formatRs(minOrder)})</span>
                    </button>
                  ) : (
                    <a
                      href={waOrderUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] hover:opacity-90 border-2 border-[var(--success-border)] text-[var(--success-text)] font-black text-[14.5px] px-4 py-3 rounded-[15px] transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>WhatsApp par Order Karein</span>
                    </a>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>

      <SiteFooter settings={settings} />
      <MobileBottomNav />
    </div>
  );
}
