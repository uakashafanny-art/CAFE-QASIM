import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, RotateCcw, ShoppingBag, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { resolveDealImage, resolveMenuItemImage } from '../../data/seedData';
import { useDeals, useMenu } from '../../hooks/useMenu';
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
import type { Settings } from '../../types/db';
import { ActionProgressButton } from '../ui/ActionProgressButton';
import { OdometerNumber } from '../ui/OdometerNumber';
import { FoodImage } from './FoodImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: Settings;
}

export function CartDrawer({ open, onClose, settings }: CartDrawerProps) {
  const { items, subtotal, addItem, setQty, removeItem, syncCatalog } = useCart();
  const { showToast } = useToast();
  const { data: menuData, isLoading: menuLoading } = useMenu();
  const { data: dealsData } = useDeals();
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
    return () => {
      for (const t of removeTimersRef.current) {
        window.clearTimeout(t);
      }
      removeTimersRef.current = [];
    };
  }, []);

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

  useEffect(() => {
    if (!menuLoading && menuData?.items && menuData.items.length > 0) {
      syncCatalog(menuData.items, dealsData ?? []);
    }
  }, [menuLoading, menuData?.items, dealsData, syncCatalog]);

  useEffect(() => {
    if (!open) return;
    setLastOrder(loadLastOrder());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const cartItemIds = useMemo(
    () => new Set(items.filter((i) => i.type === 'item').map((i) => i.id)),
    [items]
  );

  const upsellItems = useMemo(
    () => getChaiUpsellItems(menuData?.items ?? [], cartItemIds, 3),
    [menuData?.items, cartItemIds]
  );

  if (!open) return null;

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
    <div
      className="fixed inset-0 z-[85] bg-[var(--overlay-bg)] flex items-end justify-center sm:items-stretch sm:justify-end"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Aap Ka Cart"
        className="bg-[var(--surface)] text-[var(--text)] w-full max-w-[460px] max-h-[92vh] sm:max-h-screen sm:h-full overflow-y-auto rounded-t-[24px] sm:rounded-none sm:rounded-l-[24px] p-4 sm:p-[18px] pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl animate-sheet-up sm:animate-drawer-responsive flex flex-col"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-[22px] sm:text-[24px] font-bold text-[var(--text)] leading-tight">Aap Ka Cart</h3>
            <p className="text-[var(--muted)] text-xs sm:text-sm mt-0.5 leading-[1.4]">
              Quantity badlein ya item hatayein, phir COD ya WhatsApp par order karein.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cart band karein"
            className="min-w-[44px] min-h-[44px] rounded-full bg-[var(--surface-2)] text-[var(--text)] hover:opacity-85 font-black text-base inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Delivery info visible upfront before checkout */}
        <div className="bg-[var(--surface-2)] border border-[var(--border)] rounded-[14px] px-3 py-2.5 mt-2.5 mb-2.5 text-xs text-[var(--soft)] space-y-0.5">
          <div className="flex items-center justify-between gap-2 font-bold text-[var(--text)]">
            <span>Delivery: {orderEval.deliveryAreaLabel}</span>
            <span className="text-[var(--price)] whitespace-nowrap">{orderEval.deliveryTimeLabel}</span>
          </div>
          <div className="flex items-center justify-between text-[var(--muted)]">
            <span>Minimum Order: {formatRs(minOrder)}</span>
            <span>Delivery Fee: {orderEval.deliveryFeeLabel}</span>
          </div>
        </div>

        {lastOrder.length > 0 && (
          <button
            type="button"
            onClick={handleReorderLast}
            className="w-full min-h-[44px] mb-2.5 inline-flex items-center justify-center gap-2 rounded-[14px] bg-[var(--surface-2)] hover:opacity-90 border border-[var(--accent)]/40 text-[var(--nav-text)] font-extrabold text-sm px-4 py-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Pichla order dobara</span>
          </button>
        )}

        {items.length === 0 ? (
          <div className="text-center py-[34px] px-[10px] text-[var(--muted)] leading-[1.7] my-auto">
            <ShoppingBag className="w-10 h-10 text-[var(--muted)] mx-auto mb-3 opacity-75" aria-hidden="true" />
            <p className="text-[var(--soft)] font-bold">Cart khaali hai</p>
            <p className="text-xs text-[var(--muted)] mt-1">Menu se kuch add karein.</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-4 min-h-[44px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-bold text-sm px-6 py-2.5 rounded-full cursor-pointer"
            >
              Menu Dekhein
            </button>
          </div>
        ) : (
          <>
            {/* Minimum Order Progress Bar */}
            <div className="mb-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[14px] px-3 py-2.5">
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

            <div className="space-y-2.5 mb-2">
              {items.map((item) => {
                const isRemoving = Boolean(removingKeys[item.key]);
                const isSwiping = swipeState.key === item.key && swipeState.x < 0;
                const swipeX = isSwiping ? swipeState.x : 0;
                const revealRatio = Math.min(1, Math.abs(swipeX) / 85);

                return (
                  <div
                    key={item.key}
                    className={`relative rounded-[15px] overflow-hidden ${
                      isRemoving ? 'cq-delete-collapse' : ''
                    }`}
                  >
                    {/* Swipe-left red trash reveal layer (visible while dragging on touch devices) */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[var(--danger-soft)] border border-[var(--danger-border)] rounded-[15px] flex items-center justify-end pr-4 pointer-events-none"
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
                      className="relative bg-[var(--citem-bg)] rounded-[15px] p-[10px] space-y-2"
                    >
                      <div className="flex items-center gap-[11px]">
                        <div className="w-[56px] h-[56px] rounded-[11px] overflow-hidden shrink-0">
                          <FoodImage
                            src={item.image_url}
                            alt={item.name}
                            width={56}
                            height={56}
                            className="w-[56px] h-[56px] object-cover block"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-[14.5px] font-bold text-[var(--text)] leading-snug line-clamp-2">
                            {item.name}
                          </h4>
                          <div className="text-[var(--price)] text-[13.5px] font-extrabold tabular-nums mt-0.5">
                            {formatRs(item.rate)} × {item.qty} = {formatRs(item.rate * item.qty)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-[var(--border)]/60">
                        <button
                          type="button"
                          onClick={() => triggerRemoveItem(item.key)}
                          aria-label={`Remove ${item.name}`}
                          className="cq-btn-squash min-w-[44px] min-h-[44px] rounded-full text-[var(--muted)] hover:text-[var(--danger)] cursor-pointer inline-flex items-center justify-center mr-auto"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            item.qty <= 1 ? triggerRemoveItem(item.key) : setQty(item.key, item.qty - 1)
                          }
                          aria-label={`Decrease ${item.name} quantity`}
                          className="cq-btn-squash min-w-[44px] min-h-[44px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[19px] font-black cursor-pointer inline-flex items-center justify-center"
                        >
                          −
                        </button>
                        <b className="w-7 text-center text-sm font-black tabular-nums">{item.qty}</b>
                        <button
                          type="button"
                          onClick={() => setQty(item.key, item.qty + 1)}
                          aria-label={`Increase ${item.name} quantity`}
                          className="cq-btn-squash min-w-[44px] min-h-[44px] rounded-full bg-[var(--qty-bg)] hover:opacity-85 text-[var(--qty-text)] text-[19px] font-black cursor-pointer inline-flex items-center justify-center"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Saath mein? — Chai & Drinks upsells */}
              {upsellItems.length > 0 && (
                <div className="mt-2 pt-3 border-t border-[var(--border)]">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-[14px] font-black text-[var(--text)]">Saath mein?</h4>
                    <span className="text-[11px] font-bold text-[var(--muted)]">Chai &amp; Drinks</span>
                  </div>
                  <div className="space-y-2">
                    {upsellItems.map((drink) => (
                      <div
                        key={drink.id}
                        className="flex items-center gap-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[14px] p-2"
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
                          <div className="text-[13.5px] font-bold text-[var(--text)] truncate">
                            {drink.name}
                          </div>
                          <div className="text-[12.5px] font-black text-[var(--price)] tabular-nums">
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
                          className="min-h-[44px] px-3.5 rounded-[11px] bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-xs cursor-pointer shrink-0 whitespace-nowrap"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-dashed border-[var(--dashed-border)] mt-1.5 pt-3 space-y-1.5 text-sm tabular-nums">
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
              <p className="text-[11px] text-[var(--muted)] pb-1 leading-snug">
                {orderEval.isDeliveryFreeOrConfirm
                  ? 'Delivery fee: Free / Confirm on Call (pickup ya table checkout par select karein).'
                  : `Final total mein ${formatRs(deliveryFee)} delivery fee shamil hai.`}
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                ref={checkoutMagnetic.ref}
                type="button"
                disabled={belowMinOrder}
                onPointerMove={checkoutMagnetic.onPointerMove}
                onPointerLeave={checkoutMagnetic.onPointerLeave}
                onClick={() => {
                  if (belowMinOrder) return;
                  onClose();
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
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 bg-[var(--surface-2)] opacity-55 border-2 border-[var(--border)] text-[var(--muted)] font-black text-[14.5px] px-4 py-3 rounded-[15px] cursor-not-allowed transition-colors"
                  aria-disabled="true"
                  title={`Minimum order ${formatRs(minOrder)} hai. ${formatRs(remaining)} aur add karein.`}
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
          </>
        )}

        <div className="flex items-center justify-between gap-2 mt-1">
          <button
            type="button"
            onClick={() => {
              onClose();
              navigate('/cart');
            }}
            className="flex-1 min-h-[44px] text-[var(--accent-strong)] hover:opacity-85 p-[11px] text-sm font-extrabold cursor-pointer text-center"
          >
            Poora Cart Page Kholein →
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 min-h-[44px] text-[var(--muted)] hover:text-[var(--text)] p-[11px] text-sm font-bold cursor-pointer text-center"
          >
            Band karein ✕
          </button>
        </div>
      </div>
    </div>
  );
}
