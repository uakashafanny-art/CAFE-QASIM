import type { Category } from '../types/db';

const CANONICAL_SLUGS: Record<string, string> = {
  nashta: 'nashta',
  paratha: 'paratha',
  salan: 'salan',
  karahi: 'karahi',
  'roti & naan': 'roti-naan',
  bbq: 'bbq',
  'fast food': 'fast-food',
  'chai & drinks': 'chai-drinks',
};

export function slugifyCategoryName(name: string): string {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return '';
  if (CANONICAL_SLUGS[normalized]) {
    return CANONICAL_SLUGS[normalized];
  }
  return normalized
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getMenuCategoryPath(categoryName?: string | null): string {
  if (!categoryName) return '/menu';
  const trimmed = categoryName.trim();
  if (!trimmed || trimmed.toLowerCase() === 'sab') return '/menu';
  const slug = slugifyCategoryName(trimmed);
  return slug ? `/menu/${slug}` : '/menu';
}

export function findCategoryBySlug(
  slug: string | undefined,
  categories: Category[]
): Category | null {
  if (!slug) return null;
  const clean = slug.trim().toLowerCase();
  if (!clean || clean === 'all' || clean === 'sab') return null;

  for (const cat of categories) {
    if (slugifyCategoryName(cat.name) === clean) {
      return cat;
    }
  }
  return null;
}
