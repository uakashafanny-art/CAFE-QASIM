import { useEffect, useState } from 'react';
import { EyeOff, Film, Image as ImageIcon, RotateCcw, Save, Sparkles, Upload } from 'lucide-react';
import {
  normalizeBannerType,
  validateBannerImageUrl,
  validateDirectVideoUrl,
} from '../../lib/bannerConfig';
import type { BannerType } from '../../types/db';
import { CategoryBanner } from '../site/CategoryBanner';

export interface BannerDraft {
  bannerType: BannerType;
  videoUrl: string;
  posterUrl: string;
  imageUrl: string;
  caption: string;
}

interface BannerRowCardProps {
  rowKey: string;
  label: string;
  initialDraft: BannerDraft;
  fallbackImageUrl?: string | null;
  onUploadVideo: (file: File, rowKey: string) => Promise<{ videoUrl: string; posterUrl: string; isSessionOnly: boolean }>;
  onUploadImage: (file: File, rowKey: string) => Promise<string>;
  onSave: (draft: BannerDraft, successMessage: string) => Promise<void>;
  onNotify: (msg: string, variant: 'success' | 'error' | 'info') => void;
}

const TYPE_OPTIONS: Array<{ value: BannerType; label: string; hint: string; icon: typeof Sparkles }> = [
  { value: 'default', label: 'Default', hint: 'Real Footage', icon: Sparkles },
  { value: 'video', label: 'Video', hint: 'MP4 / WebM', icon: Film },
  { value: 'image', label: 'Image', hint: 'JPG / PNG / WebP', icon: ImageIcon },
  { value: 'none', label: 'None', hint: 'Hide Banner', icon: EyeOff },
];

const TYPE_BADGE: Record<BannerType, { label: string; cls: string }> = {
  default: { label: 'Default', cls: 'bg-[var(--surface-2)] text-[var(--muted)] border-[var(--border)]' },
  video: { label: 'Video', cls: 'bg-[#f97316]/15 text-[var(--accent-dark)] border-[#f97316]/45' },
  image: { label: 'Image', cls: 'bg-[var(--info-soft)] text-[var(--info-text)] border-[var(--info-border)]' },
  none: { label: 'None', cls: 'bg-[var(--danger-soft)] text-[var(--danger-text)] border-[var(--danger-border)]' },
};

export function BannerRowCard({
  rowKey,
  label,
  initialDraft,
  fallbackImageUrl,
  onUploadVideo,
  onUploadImage,
  onSave,
  onNotify,
}: BannerRowCardProps) {
  const [draft, setDraft] = useState<BannerDraft>(initialDraft);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [saving, setSaving] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(initialDraft);
    setUrlError(null);
  }, [
    initialDraft.bannerType,
    initialDraft.videoUrl,
    initialDraft.posterUrl,
    initialDraft.imageUrl,
    initialDraft.caption,
  ]);

  const currentType = normalizeBannerType(draft.bannerType);
  const badge = TYPE_BADGE[currentType];

  const handleVideoFile = async (file: File) => {
    setUploadingMedia(true);
    setUrlError(null);
    try {
      const res = await onUploadVideo(file, rowKey);
      setDraft((prev) => ({
        ...prev,
        bannerType: 'video',
        videoUrl: res.videoUrl,
        posterUrl: res.posterUrl,
      }));
      onNotify(
        res.isSessionOnly
          ? `${label}: Video aur 1st-frame poster tayyar! Save dabayein (Supabase connect hone par permanent save hoga).`
          : `${label}: Video aur 1st-frame poster upload ho gaye — ab Save dabayein.`,
        'success'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Video upload nahi ho saka', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleImageFile = async (file: File) => {
    setUploadingMedia(true);
    setUrlError(null);
    try {
      const imageUrl = await onUploadImage(file, rowKey);
      setDraft((prev) => ({
        ...prev,
        bannerType: 'image',
        imageUrl,
      }));
      onNotify(`${label}: Image upload ho gayi — ab Save dabayein.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Image upload nahi ho saki', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handlePosterImageFile = async (file: File) => {
    setUploadingMedia(true);
    setUrlError(null);
    try {
      const posterUrl = await onUploadImage(file, `${rowKey}-poster`);
      setDraft((prev) => ({
        ...prev,
        posterUrl,
      }));
      onNotify(`${label}: Real photo / poster update ho gayi — ab Save dabayein.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Photo upload nahi ho saki', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSaveClick = async () => {
    setUrlError(null);
    if (currentType === 'video') {
      const check = validateDirectVideoUrl(draft.videoUrl);
      if (!check.valid) {
        setUrlError(check.error ?? 'Invalid video URL');
        onNotify(check.error ?? 'Invalid video URL', 'error');
        return;
      }
    }
    if (currentType === 'image') {
      const check = validateBannerImageUrl(draft.imageUrl);
      if (!check.valid) {
        setUrlError(check.error ?? 'Invalid image URL');
        onNotify(check.error ?? 'Invalid image URL', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({ ...draft, bannerType: currentType }, `${label} banner save ho gaya`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Banner save nahi ho saka', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleResetClick = async () => {
    setUrlError(null);
    const resetDraft: BannerDraft = {
      bannerType: 'default',
      videoUrl: '',
      posterUrl: '',
      imageUrl: '',
      caption: '',
    };
    setDraft(resetDraft);
    setSaving(true);
    try {
      await onSave(resetDraft, `${label} ko Default par wapas kar diya gaya`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Reset fail ho gaya', 'error');
    } finally {
      setSaving(false);
    }
  };

  const slugId = rowKey.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return (
    <article
      className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 sm:p-5 space-y-4"
      data-testid={`banner-row-${slugId}`}
    >
      {/* Row Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-2.5">
          <h3 className="text-base sm:text-lg font-black text-[var(--text)]">{label}</h3>
          <span className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${badge.cls}`}>
            {badge.label}
          </span>
        </div>

        <button
          type="button"
          disabled={saving || uploadingMedia}
          onClick={handleResetClick}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs font-bold text-[var(--soft)] hover:opacity-90 cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Default par wapas
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Preview */}
        <div className="lg:col-span-5 space-y-2">
          <div className="text-xs font-bold text-[var(--muted)]">Live Preview — {label}</div>
          {currentType === 'none' ? (
            <div className="h-[230px] rounded-[20px] border border-dashed border-[var(--border)] bg-[var(--bg)] flex flex-col items-center justify-center text-center p-4">
              <EyeOff className="w-7 h-7 text-[var(--muted)] mb-2" />
              <div className="text-sm font-bold text-[var(--text)]">Banner Chhupaya Hua Hai (None)</div>
              <div className="text-xs text-[var(--muted)] mt-1">
                Customer site par {label} tab mein banner nahi dikhega.
              </div>
            </div>
          ) : (
            <CategoryBanner
              key={`preview-${rowKey}-${currentType}-${draft.videoUrl}-${draft.imageUrl}-${draft.posterUrl}`}
              categoryName={rowKey}
              bannerType={currentType}
              videoUrl={draft.videoUrl || null}
              posterUrl={draft.posterUrl || null}
              imageUrl={draft.imageUrl || null}
              caption={draft.caption || null}
              fallbackImageUrl={fallbackImageUrl}
            />
          )}
        </div>

        {/* Right: Controls */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Type Selector */}
          <div>
            <span className="block text-xs font-bold text-[var(--muted)] mb-1.5">Banner Type</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TYPE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = currentType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setUrlError(null);
                      setDraft((prev) => ({ ...prev, bannerType: opt.value }));
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#f97316]/15 border-[var(--accent-strong)] text-[var(--text)]'
                        : 'bg-[var(--bg)] border-[var(--border)] text-[var(--soft)] hover:border-[var(--accent-strong)]/60'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-1 ${active ? 'text-[var(--accent-strong)]' : 'text-[var(--muted)]'}`} />
                    <div className="text-xs font-black leading-tight">{opt.label}</div>
                    <div className="text-[10px] text-[var(--muted)] mt-0.5">{opt.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Video & Real Photo Upload + Links */}
          <div className="bg-[var(--bg)] border border-[var(--border)] rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-black text-[var(--text)]">Video ya Real Photo Badlein (max 25 MB)</div>
                <div className="text-[11px] text-[var(--muted)]">
                  Video upload se 1st frame poster khud banta hai, ya apni real photo alag se lagayein.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex items-center gap-1.5 bg-[var(--accent-strong)] hover:bg-[var(--accent)] text-white text-xs font-black px-3 py-2 rounded-xl cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingMedia ? 'Uploading...' : 'Video Upload'}
                  <input
                    type="file"
                    accept="video/mp4,video/webm,.mp4,.webm"
                    disabled={uploadingMedia}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleVideoFile(file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] text-xs font-black px-3 py-2 rounded-xl cursor-pointer hover:opacity-90">
                  <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-strong)]" />
                  {uploadingMedia ? 'Uploading...' : 'Real Photo Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    disabled={uploadingMedia}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageFile(file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                <label className="inline-flex items-center gap-1.5 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--soft)] text-xs font-bold px-3 py-2 rounded-xl cursor-pointer hover:opacity-90">
                  <ImageIcon className="w-3.5 h-3.5 text-[var(--muted)]" />
                  Poster Photo
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                    disabled={uploadingMedia}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handlePosterImageFile(file);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor={`video-url-${slugId}`} className="block text-[11px] font-bold text-[var(--muted)] mb-1">
                  Video Link Paste Karein (.mp4 / .webm)
                </label>
                <input
                  id={`video-url-${slugId}`}
                  type="url"
                  value={draft.videoUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      videoUrl: val,
                      bannerType: val.trim() ? 'video' : prev.bannerType,
                    }));
                    if (val.trim()) {
                      const check = validateDirectVideoUrl(val);
                      setUrlError(check.valid ? null : check.error ?? null);
                    } else {
                      setUrlError(null);
                    }
                  }}
                  placeholder="https://.../video.mp4"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-xs outline-none"
                />
              </div>

              <div>
                <label htmlFor={`image-url-${slugId}`} className="block text-[11px] font-bold text-[var(--muted)] mb-1">
                  Real Photo URL (Image mode ke liye)
                </label>
                <input
                  id={`image-url-${slugId}`}
                  type="text"
                  value={draft.imageUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      imageUrl: val,
                      bannerType: val.trim() ? 'image' : prev.bannerType,
                    }));
                    setUrlError(null);
                  }}
                  placeholder="https://.../real-photo.jpg"
                  className="w-full px-3 py-2 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-xs outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor={`poster-url-${slugId}`} className="block text-[11px] font-bold text-[var(--muted)] mb-1">
                Video Poster / Fallback Photo URL (Optional — video load hone se pehle dikhti hai)
              </label>
              <input
                id={`poster-url-${slugId}`}
                type="text"
                value={draft.posterUrl}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({ ...prev, posterUrl: val }));
                }}
                placeholder="Khali chhorne par category ki photo ya video ka 1st frame dikhega"
                className="w-full px-3 py-2 rounded-lg bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-xs outline-none"
              />
            </div>

            {urlError && (
              <p role="alert" className="text-xs font-bold text-[var(--danger-text)]">
                {urlError}
              </p>
            )}

            {draft.posterUrl && (
              <div className="flex items-center gap-3 pt-1">
                <img
                  src={draft.posterUrl}
                  alt={`${label} video poster`}
                  className="w-20 h-12 object-cover rounded-lg border border-[var(--border)]"
                />
                <div className="text-[11px] text-[var(--muted)]">
                  <span className="font-bold text-[var(--success)]">Poster Ready</span> — Save karne par video ke peeche dikhegi.
                </div>
              </div>
            )}
          </div>

          {/* Caption + Save */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <label htmlFor={`caption-${slugId}`} className="block text-xs font-bold text-[var(--muted)] mb-1">
                Banner Caption (Optional)
              </label>
              <input
                id={`caption-${slugId}`}
                type="text"
                value={draft.caption}
                onChange={(e) => setDraft((prev) => ({ ...prev, caption: e.target.value }))}
                placeholder="Khali chhorne par default caption dikhega"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--input-bg)] border border-[var(--border)] focus:border-[var(--accent-strong)] text-[var(--text)] text-sm outline-none"
              />
            </div>

            <button
              type="button"
              disabled={saving || uploadingMedia}
              onClick={handleSaveClick}
              className="inline-flex items-center justify-center gap-2 bg-[var(--accent-strong)] hover:bg-[var(--accent)] disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-sm transition-colors cursor-pointer shrink-0 min-h-[42px]"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
