import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { EyeOff, Film, Image as ImageIcon, RotateCcw, Save, Sparkles, Upload } from 'lucide-react';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { CategoryBanner } from '../../components/site/CategoryBanner';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { SEED_SETTINGS } from '../../data/seedData';
import { useMenu, useSettings } from '../../hooks/useMenu';
import { menuService } from '../../services/menuService';
import { settingsService } from '../../services/settingsService';
import { storageService } from '../../services/storageService';
import type { BannerType, Category, Settings } from '../../types/db';

interface BannerDraft {
  bannerType: BannerType;
  videoUrl: string;
  posterUrl: string;
  imageUrl: string;
  caption: string;
}

const TYPE_OPTIONS: Array<{ value: BannerType; label: string; hint: string; icon: typeof Sparkles }> = [
  { value: 'scene', label: 'Scene (Default)', hint: 'Animated SVG', icon: Sparkles },
  { value: 'video', label: 'Video', hint: 'MP4 / WebM', icon: Film },
  { value: 'image', label: 'Image', hint: 'JPG / PNG / WebP', icon: ImageIcon },
  { value: 'none', label: 'None', hint: 'Banner chhupayein', icon: EyeOff },
];

const TYPE_BADGE: Record<BannerType, { label: string; cls: string }> = {
  scene: { label: 'Scene', cls: 'bg-[#0b453c] text-[#a7d8cb] border-[#0e5a4d]' },
  video: { label: 'Video', cls: 'bg-[#f97316]/20 text-[#fb923c] border-[#f97316]/50' },
  image: { label: 'Image', cls: 'bg-[#38bdf8]/20 text-[#7dd3fc] border-[#38bdf8]/40' },
  none: { label: 'Hidden', cls: 'bg-[#ef4444]/15 text-[#fca5a5] border-[#ef4444]/40' },
};

function draftFromTarget(
  targetKey: string,
  settings: Settings,
  categories: Category[]
): BannerDraft {
  if (targetKey === 'Sab') {
    return {
      bannerType: settings.all_banner_type ?? 'scene',
      videoUrl: settings.all_banner_video_url ?? '',
      posterUrl: settings.all_banner_poster_url ?? '',
      imageUrl: settings.all_banner_image_url ?? '',
      caption: settings.all_banner_caption ?? '',
    };
  }
  const cat = categories.find((c) => c.name === targetKey);
  return {
    bannerType: cat?.banner_type ?? 'scene',
    videoUrl: cat?.banner_video_url ?? '',
    posterUrl: cat?.banner_poster_url ?? '',
    imageUrl: cat?.banner_image_url ?? '',
    caption: cat?.banner_caption ?? '',
  };
}

export default function BannersPage() {
  const { isConfigured } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: menuData, isLoading: menuLoading, error: menuError, refetch: refetchMenu } = useMenu(true);
  const { data: settingsData, isLoading: settingsLoading } = useSettings();

  const settings = settingsData ?? SEED_SETTINGS;
  const categories = menuData?.categories ?? [];

  const targetKeys = useMemo(() => ['Sab', ...categories.map((c) => c.name)], [categories]);
  const [selectedKey, setSelectedKey] = useState<string>('Sab');
  const [draft, setDraft] = useState<BannerDraft>(() =>
    draftFromTarget('Sab', settings, categories)
  );
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(draftFromTarget(selectedKey, settings, categories));
  }, [selectedKey, settingsData, menuData]);

  const activeCategoryObj = useMemo(
    () => (selectedKey === 'Sab' ? null : categories.find((c) => c.name === selectedKey) ?? null),
    [selectedKey, categories]
  );

  const handleVideoUpload = async (file: File) => {
    setUploadingMedia(true);
    try {
      const { videoUrl, posterUrl, isSessionOnly } = await storageService.uploadCategoryVideo(
        file,
        selectedKey
      );
      setDraft((prev) => ({
        ...prev,
        bannerType: 'video',
        videoUrl,
        posterUrl,
      }));
      showToast(
        isSessionOnly
          ? 'Video aur poster tayyar! (Demo mode mein session ke baad save ke liye Supabase connect karein)'
          : 'Video aur auto-poster upload ho gaye — ab Save Banner dabayein',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Video upload nahi ho saka', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploadingMedia(true);
    try {
      const imageUrl = await storageService.uploadCategoryImage(file, selectedKey);
      setDraft((prev) => ({
        ...prev,
        bannerType: 'image',
        imageUrl,
      }));
      showToast('Banner image upload ho gayi — ab Save Banner dabayein', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload nahi ho saki', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const persistBanner = async (nextDraft: BannerDraft, successMessage: string) => {
    if (nextDraft.bannerType === 'video' && !nextDraft.videoUrl.trim()) {
      showToast('Video banner ke liye MP4/WebM video upload karein ya URL dein', 'error');
      return;
    }
    if (nextDraft.bannerType === 'image' && !nextDraft.imageUrl.trim()) {
      showToast('Image banner ke liye photo upload karein ya URL dein', 'error');
      return;
    }

    setSaving(true);
    try {
      const captionVal = nextDraft.caption.trim() || null;
      const videoVal = nextDraft.videoUrl.trim() || null;
      const posterVal = nextDraft.posterUrl.trim() || null;
      const imageVal = nextDraft.imageUrl.trim() || null;

      if (selectedKey === 'Sab') {
        await settingsService.update({
          all_banner_type: nextDraft.bannerType,
          all_banner_video_url: videoVal,
          all_banner_poster_url: posterVal,
          all_banner_image_url: imageVal,
          all_banner_caption: captionVal,
        });
      } else if (activeCategoryObj) {
        await menuService.updateCategoryBanner(activeCategoryObj.id, {
          banner_type: nextDraft.bannerType,
          banner_video_url: videoVal,
          banner_poster_url: posterVal,
          banner_image_url: imageVal,
          banner_caption: captionVal,
        });
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
        queryClient.invalidateQueries({ queryKey: ['settings'] }),
      ]);
      showToast(successMessage, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Banner save nahi ho saka', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    persistBanner(draft, `${selectedKey} banner save ho gaya`);
  };

  const handleResetDefault = () => {
    const resetDraft: BannerDraft = {
      bannerType: 'scene',
      videoUrl: '',
      posterUrl: '',
      imageUrl: '',
      caption: '',
    };
    setDraft(resetDraft);
    persistBanner(resetDraft, `${selectedKey} ko Default Scene par wapas kar diya gaya`);
  };

  return (
    <AdminLayout title="Category Banners">
      <div className="space-y-5">
        {/* Category Selector Strip */}
        <div className="bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-white">Category Chunein ("Sab" aur har Category)</h2>
              <p className="text-xs text-[#a7d8cb]">
                Customer site par har tab ke upar alag animated scene, video ya photo banner lagayein.
              </p>
            </div>
            {!isConfigured && (
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#0b453c] text-[#fb923c] border border-[#0e5a4d]">
                Demo Mode (category-media ready)
              </span>
            )}
          </div>

          {menuLoading || settingsLoading ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="h-11 w-28 rounded-xl bg-[#0b453c] animate-pulse shrink-0" />
              ))}
            </div>
          ) : menuError ? (
            <ErrorState message="Categories load nahi huin" onRetry={() => refetchMenu()} />
          ) : targetKeys.length === 0 ? (
            <EmptyState title="Koi category nahi mili" />
          ) : (
            <div className="flex flex-wrap gap-2">
              {targetKeys.map((key) => {
                const isSelected = key === selectedKey;
                const catType: BannerType =
                  key === 'Sab'
                    ? settings.all_banner_type ?? 'scene'
                    : categories.find((c) => c.name === key)?.banner_type ?? 'scene';
                const badge = TYPE_BADGE[catType];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedKey(key)}
                    className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-extrabold border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#f97316] border-[#fb923c] text-white'
                        : 'bg-[#06231f] border-[#0e5a4d] text-[#d7f0e8] hover:bg-[#0b453c]'
                    }`}
                  >
                    <span>{key}</span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                        isSelected ? 'bg-white/20 text-white border-white/30' : badge.cls
                      }`}
                    >
                      {badge.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Main Editor + Live Preview */}
        <div className="grid lg:grid-cols-12 gap-5 items-start">
          {/* Left: Form Controls */}
          <div className="lg:col-span-6 bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#0e5a4d] pb-3">
              <div>
                <h3 className="text-base font-black text-white">
                  {selectedKey} <span className="text-[#fb923c]">Banner Settings</span>
                </h3>
                <p className="text-xs text-[#a7d8cb]">
                  Max file size 25 MB • Bucket: <code className="text-[#fb923c]">category-media</code>
                </p>
              </div>
              <button
                type="button"
                disabled={saving || uploadingMedia}
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0b453c] hover:bg-[#0e5a4d] text-xs font-bold text-[#d7f0e8] cursor-pointer disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Default Scene par wapas
              </button>
            </div>

            {/* Banner Type Selector */}
            <div>
              <span className="block text-xs font-bold text-[#a7d8cb] mb-2">Banner Type</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {TYPE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = draft.bannerType === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, bannerType: opt.value }))}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#f97316]/20 border-[#f97316] text-white'
                          : 'bg-[#06231f] border-[#0e5a4d] text-[#d7f0e8] hover:border-[#fb923c]/60'
                      }`}
                    >
                      <Icon className={`w-4 h-4 mb-1 ${active ? 'text-[#fb923c]' : 'text-[#a7d8cb]'}`} />
                      <div className="text-xs font-black leading-tight">{opt.label}</div>
                      <div className="text-[10px] text-[#a7d8cb] mt-0.5">{opt.hint}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Video Upload & Poster */}
            {draft.bannerType === 'video' && (
              <div className="bg-[#06231f] border border-[#0e5a4d] rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-white">Video Upload (MP4 / WebM)</div>
                    <div className="text-[11px] text-[#a7d8cb]">
                      Upload par pehle frame se poster khud ban jayega.
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 bg-[#f97316] hover:bg-[#fb923c] text-white text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingMedia ? 'Uploading...' : 'Video Chunein'}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,.mp4,.webm"
                      disabled={uploadingMedia}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleVideoUpload(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label htmlFor="banner-video-url" className="block text-[11px] font-bold text-[#a7d8cb] mb-1">
                    Video URL
                  </label>
                  <input
                    id="banner-video-url"
                    type="text"
                    value={draft.videoUrl}
                    onChange={(e) => setDraft((prev) => ({ ...prev, videoUrl: e.target.value }))}
                    placeholder="https://.../category-media/karahi.mp4"
                    className="w-full px-3 py-2 rounded-lg bg-[#08302a] border border-[#0e5a4d] text-white text-xs outline-none focus:border-[#f97316]"
                  />
                </div>

                {draft.posterUrl && (
                  <div className="flex items-center gap-3 pt-1">
                    <img
                      src={draft.posterUrl}
                      alt="Auto generated video poster"
                      className="w-24 h-14 object-cover rounded-lg border border-[#0e5a4d]"
                    />
                    <div className="text-[11px] text-[#a7d8cb]">
                      <div className="font-bold text-[#22c55e]">Auto Poster Ready (1st Frame)</div>
                      <div>Data-saver aur reduced-motion par yehi dikhega.</div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Image Upload */}
            {draft.bannerType === 'image' && (
              <div className="bg-[#06231f] border border-[#0e5a4d] rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black text-white">Banner Photo Upload (JPG / PNG / WebP)</div>
                    <div className="text-[11px] text-[#a7d8cb]">Max 25 MB, landscape ratio behtar hai.</div>
                  </div>
                  <label className="inline-flex items-center gap-1.5 bg-[#f97316] hover:bg-[#fb923c] text-white text-xs font-black px-3.5 py-2 rounded-xl cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingMedia ? 'Uploading...' : 'Photo Chunein'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                      disabled={uploadingMedia}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div>
                  <label htmlFor="banner-image-url" className="block text-[11px] font-bold text-[#a7d8cb] mb-1">
                    Image URL
                  </label>
                  <input
                    id="banner-image-url"
                    type="text"
                    value={draft.imageUrl}
                    onChange={(e) => setDraft((prev) => ({ ...prev, imageUrl: e.target.value }))}
                    placeholder="https://.../category-media/karahi.jpg"
                    className="w-full px-3 py-2 rounded-lg bg-[#08302a] border border-[#0e5a4d] text-white text-xs outline-none focus:border-[#f97316]"
                  />
                </div>
              </div>
            )}

            {/* Caption */}
            {draft.bannerType !== 'none' && (
              <div>
                <label htmlFor="banner-caption" className="block text-xs font-bold text-[#a7d8cb] mb-1.5">
                  Banner Caption (Optional)
                </label>
                <input
                  id="banner-caption"
                  type="text"
                  value={draft.caption}
                  onChange={(e) => setDraft((prev) => ({ ...prev, caption: e.target.value }))}
                  placeholder="Khali chhorne par default animated caption dikhega"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#06231f] border border-[#0e5a4d] focus:border-[#f97316] text-white text-sm outline-none"
                />
              </div>
            )}

            <button
              type="button"
              disabled={saving || uploadingMedia}
              onClick={handleSave}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#f97316] hover:bg-[#fb923c] disabled:opacity-50 text-white font-black py-3.5 rounded-2xl text-sm transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Save Ho Raha Hai...' : `${selectedKey} Banner Save Karein`}
            </button>
          </div>

          {/* Right: Live Preview */}
          <div className="lg:col-span-6 bg-[#08302a] border border-[#0e5a4d] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white">Live Preview — {selectedKey}</h3>
              <span className="text-xs font-bold text-[#fb923c]">
                Mode: {TYPE_BADGE[draft.bannerType].label}
              </span>
            </div>

            {draft.bannerType === 'none' ? (
              <div className="h-[205px] rounded-[20px] border border-dashed border-[#0e5a4d] bg-[#06231f] flex flex-col items-center justify-center text-center p-4">
                <EyeOff className="w-7 h-7 text-[#a7d8cb] mb-2" />
                <div className="text-sm font-bold text-white">Banner Chhupaya Hua Hai (None)</div>
                <div className="text-xs text-[#a7d8cb] mt-1">
                  Customer site par {selectedKey} tab mein banner nahi dikhega.
                </div>
              </div>
            ) : (
              <CategoryBanner
                key={`preview-${selectedKey}-${draft.bannerType}-${draft.videoUrl}-${draft.imageUrl}`}
                categoryName={selectedKey}
                bannerType={draft.bannerType}
                videoUrl={draft.videoUrl || null}
                posterUrl={draft.posterUrl || null}
                imageUrl={draft.imageUrl || null}
                caption={draft.caption || null}
              />
            )}

            <p className="text-xs text-[#a7d8cb] leading-relaxed">
              Video banner sirf tab play hota hai jab screen par dikhe. Agar customer ke phone mein Data Saver ya
              Reduced Motion on ho, ya video load na ho sake, to automatically poster ya default animated scene
              dikhaya jata hai.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
