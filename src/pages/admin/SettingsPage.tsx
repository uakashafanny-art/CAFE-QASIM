import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Save } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { ErrorState } from '../../components/ui/Primitives';
import { useToast } from '../../context/ToastContext';
import { useSettings } from '../../hooks/useMenu';
import { settingsService } from '../../services/settingsService';

export default function SettingsPage() {
  const { data: settings, isLoading, error, refetch } = useSettings();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [cafeName, setCafeName] = useState('');
  const [phone1, setPhone1] = useState('');
  const [phone2, setPhone2] = useState('');
  const [address, setAddress] = useState('');
  const [timingsText, setTimingsText] = useState('');
  const [receiptFooter, setReceiptFooter] = useState('');
  const [deliveryFee, setDeliveryFee] = useState('0');
  const [minOrder, setMinOrder] = useState('0');
  const [onlineEnabled, setOnlineEnabled] = useState(true);
  const [paperWidth, setPaperWidth] = useState<58 | 80>(80);
  const [heroVideoUrl, setHeroVideoUrl] = useState('');
  const [heroImageUrl, setHeroImageUrl] = useState('');
  const [heroBadge1, setHeroBadge1] = useState('');
  const [heroBadge2, setHeroBadge2] = useState('');
  const [heroBadge3, setHeroBadge3] = useState('');

  useEffect(() => {
    if (!settings) return;
    setCafeName(settings.cafe_name);
    setPhone1(settings.phone_1);
    setPhone2(settings.phone_2);
    setAddress(settings.address);
    setTimingsText(settings.timings_text);
    setReceiptFooter(settings.receipt_footer);
    setDeliveryFee(String(settings.delivery_fee));
    setMinOrder(String(settings.min_order));
    setOnlineEnabled(settings.online_orders_enabled);
    setPaperWidth(settings.paper_width_mm);
    setHeroVideoUrl(settings.hero_video_url ?? '');
    setHeroImageUrl(settings.hero_image_url ?? '');
    setHeroBadge1(settings.hero_badge_1 ?? '');
    setHeroBadge2(settings.hero_badge_2 ?? '');
    setHeroBadge3(settings.hero_badge_3 ?? '');
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: () =>
      settingsService.update({
        cafe_name: cafeName.trim() || 'Cafe Qasim',
        phone_1: phone1.trim(),
        phone_2: phone2.trim(),
        address: address.trim(),
        timings_text: timingsText.trim(),
        receipt_footer: receiptFooter.trim(),
        delivery_fee: Math.max(0, Math.round(Number(deliveryFee) || 0)),
        min_order: Math.max(0, Math.round(Number(minOrder) || 0)),
        online_orders_enabled: onlineEnabled,
        paper_width_mm: paperWidth,
        hero_video_url: heroVideoUrl.trim() || null,
        hero_image_url: heroImageUrl.trim() || null,
        hero_badge_1: heroBadge1.trim() || null,
        hero_badge_2: heroBadge2.trim() || null,
        hero_badge_3: heroBadge3.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
      showToast('Settings save ho gayin', 'success');
    },
    onError: (err) => showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error'),
  });

  return (
    <AdminLayout title="Website Settings">
      {isLoading ? (
        <div className="h-64 bg-[var(--skeleton-bg)] border border-[var(--border)] rounded-2xl animate-pulse" />
      ) : error ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Settings load nahi ho sakin'}
          onRetry={() => refetch()}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="max-w-2xl bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4 bg-[var(--citem-bg)] border border-[var(--border)] rounded-xl p-4">
            <div>
              <div className="font-black text-[var(--text)] text-sm">Website Par Online Orders</div>
              <div className="text-xs text-[var(--muted)]">
                Band karne par customer checkout nahi kar sakenge
              </div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={onlineEnabled}
                onChange={(e) => setOnlineEnabled(e.target.checked)}
                className="accent-[var(--success)] w-5 h-5"
              />
              <span className={`text-xs font-black ${onlineEnabled ? 'text-[var(--success)]' : 'text-[var(--danger)]'}`}>
                {onlineEnabled ? 'ON' : 'OFF'}
              </span>
            </label>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Cafe Name</label>
              <input
                type="text"
                value={cafeName}
                onChange={(e) => setCafeName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Timings Text</label>
              <input
                type="text"
                value={timingsText}
                onChange={(e) => setTimingsText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Phone 1</label>
              <input
                type="text"
                value={phone1}
                onChange={(e) => setPhone1(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Phone 2</label>
              <input
                type="text"
                value={phone2}
                onChange={(e) => setPhone2(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--soft)] mb-1">Address</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="grid sm:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Delivery Fee (Rs)</label>
              <input
                type="number"
                min="0"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Minimum Order (Rs)</label>
              <input
                type="number"
                min="0"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm tabular-nums outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Receipt Paper Width</label>
              <select
                value={paperWidth}
                onChange={(e) => setPaperWidth(Number(e.target.value) as 58 | 80)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm font-bold outline-none focus:border-[var(--accent)]"
              >
                <option value={80}>80mm (48 chars)</option>
                <option value={58}>58mm (32 chars)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[var(--soft)] mb-1">Receipt Footer Message</label>
            <input
              type="text"
              value={receiptFooter}
              onChange={(e) => setReceiptFooter(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]"
            />
          </div>

          <section className="space-y-3 border-t border-[var(--border)] pt-5">
            <div>
              <h2 className="text-base font-black text-[var(--text)]">Homepage Hero Settings</h2>
              <p className="text-xs text-[var(--muted)] mt-1">Homepage ki main video/image aur teen highlight prices yahan se badlein. Category ki Karahi/Nashta videos ke liye Website Videos option use karein.</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Homepage Video URL (MP4 / WebM)</label>
              <input type="url" value={heroVideoUrl} onChange={(e) => setHeroVideoUrl(e.target.value)} placeholder="https://.../homepage.mp4" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]" />
              <p className="text-[11px] text-[var(--muted)] mt-1">Khali chhorne par neeche di hui image use hogi.</p>
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--soft)] mb-1">Homepage Image / Video Poster URL</label>
              <input type="url" value={heroImageUrl} onChange={(e) => setHeroImageUrl(e.target.value)} placeholder="https://.../homepage.jpg" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]" />
            </div>
            <div className="grid sm:grid-cols-3 gap-3.5">
              <div><label className="block text-xs font-bold text-[var(--soft)] mb-1">Highlight 1</label><input type="text" value={heroBadge1} onChange={(e) => setHeroBadge1(e.target.value)} placeholder="Chicken Karahi Half — Rs 900" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]" /></div>
              <div><label className="block text-xs font-bold text-[var(--soft)] mb-1">Highlight 2</label><input type="text" value={heroBadge2} onChange={(e) => setHeroBadge2(e.target.value)} placeholder="BBQ Platter — Rs 2,499" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]" /></div>
              <div><label className="block text-xs font-bold text-[var(--soft)] mb-1">Highlight 3</label><input type="text" value={heroBadge3} onChange={(e) => setHeroBadge3(e.target.value)} placeholder="Kashmiri Chai — Rs 200" className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] text-[var(--text)] text-sm outline-none focus:border-[var(--accent)]" /></div>
            </div>
          </section>

          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex items-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black text-sm px-6 py-3 rounded-full cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saveMutation.isPending ? 'Saving...' : 'Settings Save Karein'}</span>
          </button>
        </form>
      )}
    </AdminLayout>
  );
}
