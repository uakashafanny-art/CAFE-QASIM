import { HERO_IMAGE } from '../data/seedData';
import type { Settings } from '../types/db';

export const DEFAULT_HERO_CHIPS: string[] = [
  'Chicken Karahi Half — Rs 900',
  'BBQ Platter — Rs 2,499',
  'Kashmiri Chai — Rs 200',
];

export const DEFAULT_MARQUEE_TEXT =
  'FAMILY DEAL Rs 1,999  •  BBQ PLATTER DEAL Rs 2,499  •  STUDENT DEAL Rs 599  •  KASHMIRI CHAI Rs 200  •  CASH ON DELIVERY SADIQABAD  •  ';

export const HERO_OPTIONAL_COLUMNS = [
  'hero_image_url',
  'hero_subtitle',
  'hero_chips',
  'marquee_text',
] as const;

export function resolveHeroImage(settings?: Partial<Settings> | null): string {
  const custom = settings?.hero_image_url?.trim();
  if (!custom) return HERO_IMAGE;
  if (custom.startsWith('/') || custom.startsWith('http://') || custom.startsWith('https://') || custom.startsWith('data:image/')) {
    return custom;
  }
  return HERO_IMAGE;
}

export function resolveHeroSubtitle(settings: Pick<Settings, 'address' | 'timings_text' | 'hero_subtitle'>): string {
  const custom = settings.hero_subtitle?.trim();
  if (custom) return custom;
  return `${settings.address} • ${settings.timings_text}`;
}

export function resolveHeroChips(settings?: Partial<Settings> | null): string[] {
  if (!Array.isArray(settings?.hero_chips)) return DEFAULT_HERO_CHIPS;
  const cleaned = settings.hero_chips.map((c) => String(c ?? '').trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned.slice(0, 3) : DEFAULT_HERO_CHIPS;
}

export function resolveMarqueeText(settings?: Partial<Settings> | null): string {
  const custom = settings?.marquee_text?.trim();
  if (!custom) return DEFAULT_MARQUEE_TEXT;
  return `${custom}  •  `;
}

export function isHeroColumnMissingError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  if (!HERO_OPTIONAL_COLUMNS.some((col) => msg.includes(col))) return false;
  return (
    error.code === 'PGRST204' ||
    error.code === '42703' ||
    msg.includes('could not find') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}
