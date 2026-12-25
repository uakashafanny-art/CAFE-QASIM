import type { BannerType } from '../types/db';

export interface DefaultBannerConfig {
  src: string;
  before: string;
  highlight: string;
  after: string;
}

/**
 * Default category video footage & captions matching the reference demo FOOTAGE table
 * (02_TRD.md section 7b).
 */
export const DEFAULT_BANNERS: Record<string, DefaultBannerConfig> = {
  Sab: {
    src: 'https://videos.pexels.com/video-files/4926209/4926209-hd_1366_720_30fps.mp4',
    before: 'Asal Kitchen, ',
    highlight: 'Garam Garam',
    after: ' — Category Tap Karein',
  },
  Nashta: {
    src: 'https://assets.mixkit.co/videos/4118/4118-720.mp4',
    before: 'Subah Ka ',
    highlight: 'Nashta',
    after: ' — Channay, Anda, Halwa Puri',
  },
  Paratha: {
    src: 'https://assets.mixkit.co/videos/4118/4118-720.mp4',
    before: 'Tawa Par ',
    highlight: 'Paratha',
    after: ' — Garam Garam & Crispy',
  },
  Salan: {
    src: 'https://assets.mixkit.co/videos/3806/3806-720.mp4',
    before: 'Laal Masala ',
    highlight: 'Salan Pak Raha',
    after: ' — Garam Deg',
  },
  Karahi: {
    src: 'https://videos.pexels.com/video-files/4926209/4926209-hd_1366_720_30fps.mp4',
    before: 'Karahi ',
    highlight: 'Aag Par',
    after: ' — Chef Ke Haath Ka Kamal',
  },
  'Roti & Naan': {
    src: 'https://assets.mixkit.co/videos/4118/4118-720.mp4',
    before: 'Taza Tandoori ',
    highlight: 'Roti & Naan',
    after: ' — Garam Garam',
  },
  BBQ: {
    src: 'https://assets.mixkit.co/videos/2993/2993-720.mp4',
    before: 'Grill Par ',
    highlight: 'BBQ Pak Raha',
    after: ' — Dhuaan Uth Raha',
  },
  'Fast Food': {
    src: 'https://assets.mixkit.co/videos/3537/3537-720.mp4',
    before: 'Chicken Burger ',
    highlight: 'Fries Ke Saath',
    after: ' — Fresh Tayyar',
  },
  'Chai & Drinks': {
    src: 'https://videos.pexels.com/video-files/8748751/8748751-hd_1366_720_25fps.mp4',
    before: 'Garam Chai ',
    highlight: 'Cup Mein',
    after: ' — Karak Doodh Patti',
  },
};

export function getDefaultBanner(categoryName: string): DefaultBannerConfig {
  return DEFAULT_BANNERS[categoryName] ?? DEFAULT_BANNERS.Sab;
}

export function normalizeBannerType(value: unknown): BannerType {
  if (value === 'default' || value === 'video' || value === 'image' || value === 'none') {
    return value;
  }
  return 'default';
}

export function validateDirectVideoUrl(rawUrl: string): { valid: boolean; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Direct MP4 ya WebM video URL likhein.' };
  }
  if (trimmed.startsWith('blob:')) {
    return { valid: true };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, error: 'Sahi https:// URL paste karein.' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, error: 'Sirf http:// ya https:// video link allow hai.' };
  }
  const pathname = parsed.pathname.toLowerCase();
  if (!pathname.endsWith('.mp4') && !pathname.endsWith('.webm')) {
    return {
      valid: false,
      error: 'Direct .mp4 ya .webm video file link dein (YouTube/page link nahi).',
    };
  }
  return { valid: true };
}

export function validateBannerImageUrl(rawUrl: string): { valid: boolean; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Banner image upload karein ya URL dein.' };
  }
  if (trimmed.startsWith('/') || trimmed.startsWith('data:image/') || trimmed.startsWith('blob:')) {
    return { valid: true };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return { valid: true };
    }
    return { valid: false, error: 'Sirf http:// ya https:// image URL dein.' };
  } catch {
    return { valid: false, error: 'Sahi image URL likhein.' };
  }
}

export interface CaptionSegment {
  text: string;
  highlight: boolean;
}

/**
 * Safely splits custom captions supporting optional <span>...</span> highlight tags
 * without using dangerouslySetInnerHTML.
 */
export function parseSafeCaption(caption: string): CaptionSegment[] {
  const segments: CaptionSegment[] = [];
  const regex = /<span>(.*?)<\/span>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(caption)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: caption.slice(lastIndex, match.index), highlight: false });
    }
    if (match[1]) {
      segments.push({ text: match[1], highlight: true });
    }
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < caption.length) {
    segments.push({ text: caption.slice(lastIndex), highlight: false });
  }
  return segments.length > 0 ? segments : [{ text: caption, highlight: false }];
}

export function slugifyAssetName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
