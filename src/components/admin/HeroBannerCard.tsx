import { useEffect, useState } from 'react';
import { Image as ImageIcon, RotateCcw, Save, Upload } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '../../context/ToastContext';
import { HERO_IMAGE } from '../../data/seedData';
import {
  DEFAULT_HERO_CHIPS,
  DEFAULT_MARQUEE_TEXT,
  resolveHeroChips,
  resolveHeroImage,
  resolveHeroSubtitle,
  resolveMarqueeText,
} from '../../lib/heroConfig';
import { validateBannerImageUrl } from '../../lib/bannerConfig';
import { settingsService } from '../../services/settingsService';
import { storageService } from '../../services/storageService';
import type { Settings } from '../../types/db';

interface HeroBannerCardProps {
  settings: Settings;
}

export function HeroBannerCard({ settings }: HeroBannerCardProps) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [heroImageUrl, setHeroImageUrl] = useState(settings.hero_image_url ?? '');
  const [heroSubtitle, setHeroSubtitle] = useState(settings.hero_subtitle ?? '');
  const [chip1, setChip1] = useState(settings.hero_chips?.[0] ?? '');
  const [chip2, setChip2] = useState(settings.hero_chips?.[1] ?? '');
  const [chip3, setChip3] = useState(settings.hero_chips?.[2] ?? '');
  const [marqueeText, setMarqueeText] = useState(settings.marquee_text ?? '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    setHeroImageUrl(settings.hero_image_url ?? '');
    setHeroSubtitle(settings.hero_subtitle ?? '');
    setChip1(settings.hero_chips?.[0] ?? '');
    setChip2(settings.hero_chips?.[1] ?? '');
    setChip3(settings.hero_chips?.[2] ?? '');
    setMarqueeText(settings.marquee_text ?? '');
    setUrlError(null);
  }, [
    settings.hero_image_url,
    settings.hero_subtitle,
    settings.hero_chips,
    settings.marquee_text,
  ]);

  const draftChips = [chip1, chip2, chip3].map((c) => c.trim()).filter(Boolean);
  const previewSettings: Settings = {
    ...settings,
    hero_image_url: heroImageUrl.trim() || null,
    hero_subtitle: heroSubtitle.trim() || null,
    hero_chips: draftChips.length > 0 ? draftChips : null,
    marquee_text: marqueeText.trim() || null,
  };

  const previewImg = resolveHeroImage(previewSettings);
  const previewSubtitle = resolveHeroSubtitle(previewSettings);
  const previewChips = resolveHeroChips(previewSettings);
  const previewMarquee = resolveMarqueeText(previewSettings);

  const cafeParts = settings.cafe_name.trim().split(/\s+/);
  const firstWord = cafeParts[0] ?? 'CAFE';
  const restWords = cafeParts.slice(1).join(' ') || 'QASIM';

  const handleUpload = async (file: File) => {
    setUploading(true);
    setUrlError(null);
    try {
      const url = await storageService.uploadHeroImage(file);
      setHeroImageUrl(url);
      showToast('Hero image upload ho gayi — ab Save dabayein.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hero image upload nahi ho saki', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    setUrlError(null);
    const trimmedUrl = heroImageUrl.trim();
    if (trimmedUrl && !trimmedUrl.startsWith('data:image/')) {
      const check = validateBannerImageUrl(trimmedUrl);
      if (!check.valid) {
        setUrlError(check.error ?? 'Invalid image URL');
        showToast(check.error ?? 'Invalid image URL', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      await settingsService.update({
        hero_image_url: trimmedUrl || null,
        hero_subtitle: heroSubtitle.trim() || null,
        hero_chips: draftChips.length > 0 ? draftChips : null,
        marquee_text: marqueeText.trim() || null,
      });
      await queryClient.invalidateQueries({ queryKey: ['settings'] });
      showToast('Hero banner aur message save ho gaye', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save fail ho gaya', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setUrlError(null);
    setHeroImageUrl('');
    setHeroSubtitle('');
    setChip1('');
    setChip2('');
    setChip3('');
    setMarqueeText('');
    setSaving(true);
    try {
      await settingsService.update({
        hero_image_url: null,
        hero_subtitle: null,
        hero_chips: null,
        marquee_text: null,
      });
      await queryClient.invalidateQueries({ queryKey: ['settings'] });
      showToast('Hero banner ko default par wapas kar diya gaya', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Reset fail ho gaya', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <article
      className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 sm:p-5 space-y-4"
      data-testid="hero-banner-editor"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div>
          <h3 className="text-base sm:text-lg font-black text-[var(--text)]">
            Hero Banner (Top Image, Message &amp; Marquee Strip)
          </h3>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Website ke sab se upar wali tasveer, subtitle message, 3 highlight chips aur chalti hui orange patti badlein.
          </p>
        </div>

        <button
          type="button"
          disabled={saving || uploading}
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs font-bold text-[var(--soft)] hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Default par wapas
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Live Hero Preview */}
        <div className="lg:col-span-5 space-y-2">
          <div className="text-xs font-bold text-[var(--muted)]">Live Preview — Hero Banner</div>
          <div className="rounded-2xl overflow-hidden border border-[var(--border)] shadow-sm">
            <div className="relative h-[200px] w-full overflow-hidden bg-[#1c1917]">
              <img
                src={previewImg}
                alt="Hero preview"
                onError={(e) => {
                  if (e.currentTarget.src !== new URL(HERO_IMAGE, window.location.origin).href) {
                    e.currentTarget.src = HERO_IMAGE;
                  }
                }}
                className="w-full h-full object-cover"
              />
              <div
                aria-hidden="true"
                style={{ backgroundImage: 'var(--hero-shade)' }}
                className="absolute inset-0"
              />
              <div className="absolute inset-x-0 bottom-3 px-3 text-center">
                <div className="font-display text-2xl font-black text-white [text-shadow:0_2px_10px_#000] leading-tight">
                  {firstWord.toUpperCase()} <span className="text-[#fb923c]">{restWords.toUpperCase()}</span>
                </div>
                <div className="text-[11px] text-[#fff3e8] mt-0.5 line-clamp-2 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
                  {previewSubtitle}
                </div>
                <div className="flex flex-wrap gap-1 justify-center mt-2">
                  {previewChips.map((chip, idx) => (
                    <span
                      key={`${chip}-${idx}`}
                      className="bg-[var(--accent-strong)]/95 text-white text-[9.5px] font-extrabold px-2 py-0.5 rounded-full"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="bg-[var(--accent-strong)] text-white text-[11px] font-extrabold py-1.5 px-3 truncate">
              {previewMarquee}
            </div>
          </div>
        </div>

        {/* Editor Controls */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Hero Image Upload + URL */}
          <div className="bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black text-[var(--text)]">Hero Photo (Top Banner Image)</div>
                <div className="text-[11px] text-[var(--muted)]">
                  JPG / PNG / WebP upload karein ya image link paste karein (default: /images/hero.jpg).
                </div>
              </div>
              <label className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white text-xs font-black px-3 py-2 rounded-xl cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Hero Image Upload'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  disabled={uploading}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label htmlFor="hero-image-url" className="block text-[11px] font-bold text-[var(--muted)] mb-1">
                Hero Image URL (Optional)
              </label>
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[var(--muted)] shrink-0" />
                <input
                  id="hero-image-url"
                  type="text"
                  value={heroImageUrl}
                  onChange={(e) => {
                    setHeroImageUrl(e.target.value);
                    setUrlError(null);
                  }}
                  placeholder="/images/hero.jpg ya https://.../hero.jpg"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-xs outline-none"
                />
              </div>
              {urlError && (
                <p role="alert" className="text-xs font-bold text-[var(--danger-text)] mt-1">
                  {urlError}
                </p>
              )}
            </div>
          </div>

          {/* Hero Subtitle Message */}
          <div>
            <label htmlFor="hero-subtitle" className="block text-xs font-bold text-[var(--soft)] mb-1">
              Hero Banner Message / Subtitle (Optional)
            </label>
            <input
              id="hero-subtitle"
              type="text"
              value={heroSubtitle}
              onChange={(e) => setHeroSubtitle(e.target.value)}
              placeholder={`${settings.address} • ${settings.timings_text}`}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-sm outline-none"
            />
          </div>

          {/* 3 Hero Highlight Chips */}
          <div>
            <span className="block text-xs font-bold text-[var(--soft)] mb-1">
              Hero Highlight Pills (3 chhote messages)
            </span>
            <div className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                aria-label="Hero chip 1"
                value={chip1}
                onChange={(e) => setChip1(e.target.value)}
                placeholder={DEFAULT_HERO_CHIPS[0]}
                className="w-full px-3 py-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-xs outline-none"
              />
              <input
                type="text"
                aria-label="Hero chip 2"
                value={chip2}
                onChange={(e) => setChip2(e.target.value)}
                placeholder={DEFAULT_HERO_CHIPS[1]}
                className="w-full px-3 py-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-xs outline-none"
              />
              <input
                type="text"
                aria-label="Hero chip 3"
                value={chip3}
                onChange={(e) => setChip3(e.target.value)}
                placeholder={DEFAULT_HERO_CHIPS[2]}
                className="w-full px-3 py-2 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-xs outline-none"
              />
            </div>
          </div>

          {/* Marquee Strip Message + Save */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <label htmlFor="marquee-text" className="block text-xs font-bold text-[var(--soft)] mb-1">
                Scrolling Strip Message (Marquee Ticker)
              </label>
              <input
                id="marquee-text"
                type="text"
                value={marqueeText}
                onChange={(e) => setMarqueeText(e.target.value)}
                placeholder={DEFAULT_MARQUEE_TEXT.trim()}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-sm outline-none"
              />
            </div>

            <button
              type="button"
              disabled={saving || uploading}
              onClick={handleSave}
              className="inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer shrink-0 min-h-[42px]"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Hero Save Karein'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
