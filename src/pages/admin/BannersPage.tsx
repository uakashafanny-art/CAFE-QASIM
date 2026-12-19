import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AdminLayout } from '../../components/admin/AdminLayout';
import { BannerRowCard, type BannerDraft } from '../../components/admin/BannerRowCard';
import { HeroBannerCard } from '../../components/admin/HeroBannerCard';
import { EmptyState, ErrorState } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { CATEGORY_IMAGES, HERO_IMAGE, SEED_SETTINGS, resolveMenuItemImage } from '../../data/seedData';
import { useMenu, useSettings } from '../../hooks/useMenu';
import { normalizeBannerType } from '../../lib/bannerConfig';
import { menuService } from '../../services/menuService';
import { settingsService } from '../../services/settingsService';
import { storageService } from '../../services/storageService';
import type { Category } from '../../types/db';

export default function BannersPage() {
  const { isConfigured } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: menuData, isLoading: menuLoading, error: menuError, refetch: refetchMenu } = useMenu(true);
  const { data: settingsData, isLoading: settingsLoading } = useSettings();

  const settings = settingsData ?? SEED_SETTINGS;
  const categories = menuData?.categories ?? [];
  const items = menuData?.items ?? [];

  const firstItemImageByCategory = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      const resolved = resolveMenuItemImage(item);
      if (item.category_name && resolved && !map.has(item.category_name)) {
        map.set(item.category_name, resolved);
      }
    }
    return map;
  }, [items]);

  const sabDraft: BannerDraft = {
    bannerType: normalizeBannerType(settings.all_banner_type),
    videoUrl: settings.all_banner_video_url ?? '',
    posterUrl: settings.all_banner_poster_url ?? '',
    imageUrl: settings.all_banner_image_url ?? '',
    caption: settings.all_banner_caption ?? '',
  };

  const saveForSab = async (draft: BannerDraft, successMessage: string) => {
    await settingsService.update({
      all_banner_type: draft.bannerType,
      all_banner_video_url: draft.videoUrl.trim() || null,
      all_banner_poster_url: draft.posterUrl.trim() || null,
      all_banner_image_url: draft.imageUrl.trim() || null,
      all_banner_caption: draft.caption.trim() || null,
    });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['menu'] }),
      queryClient.invalidateQueries({ queryKey: ['settings'] }),
    ]);
    showToast(successMessage, 'success');
  };

  const saveForCategory = async (category: Category, draft: BannerDraft, successMessage: string) => {
    await menuService.updateCategoryBanner(category.id, {
      banner_type: draft.bannerType,
      banner_video_url: draft.videoUrl.trim() || null,
      banner_poster_url: draft.posterUrl.trim() || null,
      banner_image_url: draft.imageUrl.trim() || null,
      banner_caption: draft.caption.trim() || null,
    });
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['menu'] }),
      queryClient.invalidateQueries({ queryKey: ['settings'] }),
    ]);
    showToast(successMessage, 'success');
  };

  return (
    <AdminLayout title="Category Banners">
      <div className="space-y-4">
        <div className="bg-[var(--surface)] border border-[var(--border)] shadow-[var(--card-shadow)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black text-[var(--text)]">
              Customer Website Banners ("Sab" aur har Category)
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Har row mein live preview dekhein, video/image upload karein ya link paste karke Save karein.
            </p>
          </div>
          {!isConfigured && (
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[var(--surface-2)] text-[var(--price)] border border-[var(--border)]">
              Local Mode (bucket: category-media)
            </span>
          )}
        </div>

        {menuLoading || settingsLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-64 rounded-2xl bg-[var(--skeleton-bg)] border border-[var(--border)] animate-pulse" />
            ))}
          </div>
        ) : menuError ? (
          <ErrorState
            message={menuError instanceof Error ? menuError.message : 'Categories load nahi huin'}
            onRetry={() => refetchMenu()}
          />
        ) : (
          <div className="space-y-4">
            {/* Hero Banner Editor */}
            <HeroBannerCard settings={settings} />

            {/* "Sab" Row */}
            <BannerRowCard
              rowKey="Sab"
              label="Sab (All Categories)"
              initialDraft={sabDraft}
              fallbackImageUrl={(items[0] ? resolveMenuItemImage(items[0]) : null) ?? HERO_IMAGE}
              onUploadVideo={(file, key) => storageService.uploadCategoryVideo(file, key)}
              onUploadImage={(file, key) => storageService.uploadCategoryImage(file, key)}
              onSave={saveForSab}
              onNotify={showToast}
            />

            {categories.length === 0 ? (
              <EmptyState title="Koi category nahi mili" />
            ) : (
              categories.map((cat) => {
                const draft: BannerDraft = {
                  bannerType: normalizeBannerType(cat.banner_type),
                  videoUrl: cat.banner_video_url ?? '',
                  posterUrl: cat.banner_poster_url ?? '',
                  imageUrl: cat.banner_image_url ?? '',
                  caption: cat.banner_caption ?? '',
                };
                const fallbackImg =
                  firstItemImageByCategory.get(cat.name) ??
                  CATEGORY_IMAGES[cat.name] ??
                  HERO_IMAGE;

                return (
                  <BannerRowCard
                    key={cat.id}
                    rowKey={cat.name}
                    label={cat.name}
                    initialDraft={draft}
                    fallbackImageUrl={fallbackImg}
                    onUploadVideo={(file, key) => storageService.uploadCategoryVideo(file, key)}
                    onUploadImage={(file, key) => storageService.uploadCategoryImage(file, key)}
                    onSave={(nextDraft, msg) => saveForCategory(cat, nextDraft, msg)}
                    onNotify={showToast}
                  />
                );
              })
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
