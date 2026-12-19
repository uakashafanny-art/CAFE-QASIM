import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  History,
  Phone,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CartDrawer } from '../../components/site/CartDrawer';
import { TopBar } from '../../components/site/TopBar';
import { ConfirmDialog } from '../../components/ui/Primitives';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS, resolveDealImage, resolveMenuItemImage } from '../../data/seedData';
import { useDeals, useMenu, useSettings } from '../../hooks/useMenu';
import { resolveReorderItems } from '../../lib/customerHelpers';
import { formatPktDateTime, formatRs } from '../../lib/format';
import {
  clearOrderHistory,
  formatOrderTypeLabel,
  loadOrderHistory,
  migrateLegacyLastOrder,
  type OrderHistoryEntry,
} from '../../lib/orderHistory';

export default function OrderHistoryPage() {
  const { addItem } = useCart();
  const { showToast } = useToast();
  const { data: menuData, isLoading: menuLoading } = useMenu();
  const { data: dealsData } = useDeals();
  const { data: settingsData } = useSettings();
  const settings = settingsData ?? SEED_SETTINGS;

  const [cartOpen, setCartOpen] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [entries, setEntries] = useState<OrderHistoryEntry[]>(() => loadOrderHistory());

  useEffect(() => {
    document.title = 'Order History — Cafe Qasim';
  }, []);

  // Idempotent migration from legacy 'cafe_qasim_last_order_v1' (and enrich names/prices once menu loads)
  useEffect(() => {
    const updated = migrateLegacyLastOrder({
      liveItems: menuData?.items ?? [],
      liveDeals: dealsData ?? [],
    });
    setEntries(updated);
  }, [menuData?.items, dealsData]);

  const handleReorder = (entry: OrderHistoryEntry) => {
    const liveItems = menuData?.items ?? [];
    const liveDeals = dealsData ?? [];

    if (liveItems.length === 0 && menuLoading) {
      showToast('Menu load ho raha hai — ek lamha intezar karein.', 'info');
      return;
    }

    const { toAdd, skippedCount } = resolveReorderItems(
      entry.items.map((it) => ({ type: it.type, id: it.id, qty: it.qty })),
      liveItems,
      liveDeals,
      resolveMenuItemImage,
      resolveDealImage
    );

    if (toAdd.length === 0) {
      showToast('Is order ke items abhi khatam ya unavailable hain.', 'error');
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
        `${toAdd.length} item(s) cart mein add hue (${skippedCount} khatam hone par skip).`,
        'info'
      );
    } else {
      showToast(
        entry.orderNo
          ? `Order #${entry.orderNo} cart mein dobara add ho gaya!`
          : 'Pichla order cart mein dobara add ho gaya!',
        'success'
      );
    }
    setCartOpen(true);
  };

  const handleClearHistory = () => {
    clearOrderHistory();
    setEntries([]);
    setClearOpen(false);
    showToast('Order history saaf kar di gayi.', 'info');
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pb-20 transition-colors">
      <TopBar cafeName={settings.cafe_name} onOpenCart={() => setCartOpen(true)} showSectionNav={false} />

      <main className="max-w-[820px] mx-auto px-4 pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Link
            to="/"
            className="min-h-[44px] inline-flex items-center gap-2 text-sm font-bold text-[var(--muted)] hover:text-[var(--accent-strong)]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            Menu par Wapas Jayein
          </Link>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => setClearOpen(true)}
              data-testid="clear-order-history-btn"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--danger-soft)] border border-[var(--danger-border)] text-[var(--danger-text)] text-xs sm:text-sm font-extrabold hover:opacity-90 cursor-pointer transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>History Saaf Karein</span>
            </button>
          )}
        </div>

        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--surface-2)] border border-[var(--accent)]/30 flex items-center justify-center shrink-0 mt-0.5">
            <History className="w-5 h-5 text-[var(--accent-strong)]" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text)]">
              Order <span className="text-[var(--accent-light)]">History</span>
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1">
              Is phone / browser se kiye gaye aap ke pichlay orders yahan mehfooz hain.
            </p>
          </div>
        </div>

        {entries.length === 0 ? (
          <div
            className="mt-6 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-8 text-center"
            data-testid="order-history-empty"
          >
            <ShoppingBag className="w-10 h-10 text-[var(--muted)] mx-auto mb-3 opacity-80" aria-hidden="true" />
            <p className="text-lg font-extrabold text-[var(--text)]">Abhi koi order history nahi hai</p>
            <p className="text-sm text-[var(--muted)] mt-1 max-w-sm mx-auto">
              Jab aap Cafe Qasim se order place karenge, woh automatically yahan save ho jayega — taake track ya dobara order karna aasan ho.
            </p>
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center justify-center mt-5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm px-6 py-3 rounded-full transition-colors"
            >
              Menu Dekhein
            </Link>
          </div>
        ) : (
          <div className="mt-5 space-y-4" data-testid="order-history-list">
            {entries.map((entry) => {
              const hasTrack = Boolean(entry.orderNo && entry.phone);
              const trackUrl = hasTrack
                ? `/track?orderNo=${encodeURIComponent(String(entry.orderNo))}&phone=${encodeURIComponent(
                    entry.phone
                  )}`
                : '/track';

              return (
                <article
                  key={entry.id}
                  data-testid="order-history-card"
                  className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[var(--border)]">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-black text-[var(--text)] font-mono-num">
                          {entry.orderNo ? `Order #${entry.orderNo}` : 'Pichla Order'}
                        </h2>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[var(--surface-2)] text-[var(--nav-text)] border border-[var(--accent)]/30">
                          {formatOrderTypeLabel(entry.orderType)}
                        </span>
                        {entry.isLegacy && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--info-soft)] text-[var(--info-text)] border border-[var(--info-border)]">
                            Saved
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-[var(--muted)]">
                        {!entry.isLegacy && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{formatPktDateTime(entry.createdAt)}</span>
                          </span>
                        )}
                        {entry.phone && (
                          <span className="inline-flex items-center gap-1 font-mono-num">
                            <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{entry.phone}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="block text-[11px] font-bold text-[var(--muted)] uppercase">Total</span>
                      <span className="text-lg sm:text-xl font-black text-[var(--price)] tabular-nums whitespace-nowrap">
                        {entry.total > 0 ? formatRs(entry.total) : '—'}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-sm">
                    {entry.items.map((it, idx) => (
                      <li
                        key={`${entry.id}-${it.type}-${it.id}-${idx}`}
                        className="flex items-center justify-between gap-3 text-[var(--soft)]"
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-bold text-[var(--text)]">{it.name}</span>{' '}
                          <span className="text-[var(--muted)] tabular-nums">× {it.qty}</span>
                        </span>
                        <span className="font-bold text-[var(--text)] shrink-0 tabular-nums">
                          {it.rate > 0 ? formatRs(it.rate * it.qty) : '—'}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-3 border-t border-dashed border-[var(--dashed-border)] flex flex-col sm:flex-row gap-2.5">
                    {hasTrack && (
                      <Link
                        to={trackUrl}
                        className="sm:flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--surface-2)] border border-[var(--accent)]/40 text-[var(--price)] font-extrabold text-sm hover:opacity-90 transition-colors whitespace-nowrap"
                      >
                        <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Track Karein</span>
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => handleReorder(entry)}
                      className="sm:flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white font-black text-sm cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Dobara Order Karein</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      <ConfirmDialog
        open={clearOpen}
        title="Order History Saaf Karein?"
        message="Kya aap waqai is device se apni tamam pichli order history hatana chahte hain? Is se aap ke live orders par koi asar nahi padega."
        confirmLabel="Haan, Saaf Karein"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleClearHistory}
        onCancel={() => setClearOpen(false)}
      />

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} settings={settings} />
    </div>
  );
}
