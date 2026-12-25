import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_BANNERS,
  getDefaultBanner,
  normalizeBannerType,
  parseSafeCaption,
  slugifyAssetName,
  validateBannerImageUrl,
  validateDirectVideoUrl,
} from './bannerConfig';
import { CATEGORY_IMAGES, HERO_IMAGE, SEED_DEALS, SEED_MENU_ITEMS } from '../data/seedData';

test('normalizeBannerType maps legacy scene and invalid values to default', () => {
  assert.equal(normalizeBannerType('default'), 'default');
  assert.equal(normalizeBannerType('video'), 'video');
  assert.equal(normalizeBannerType('image'), 'image');
  assert.equal(normalizeBannerType('none'), 'none');
  assert.equal(normalizeBannerType('scene'), 'default');
  assert.equal(normalizeBannerType(null), 'default');
  assert.equal(normalizeBannerType(undefined), 'default');
  assert.equal(normalizeBannerType('unknown'), 'default');
});

test('DEFAULT_BANNERS covers Sab and all 8 categories with mp4 sources', () => {
  const keys = ['Sab', 'Nashta', 'Paratha', 'Salan', 'Karahi', 'Roti & Naan', 'BBQ', 'Fast Food', 'Chai & Drinks'];
  for (const key of keys) {
    const entry = getDefaultBanner(key);
    assert.ok(entry.src.endsWith('.mp4'), `Expected mp4 for ${key}`);
    assert.ok(entry.highlight.length > 0, `Expected highlight span text for ${key}`);
  }
  assert.equal(DEFAULT_BANNERS.Karahi.highlight, 'Aag Par');
});

test('validateDirectVideoUrl accepts valid direct mp4/webm URLs and rejects page links', () => {
  assert.equal(validateDirectVideoUrl('https://cdn.example.com/karahi.mp4').valid, true);
  assert.equal(validateDirectVideoUrl('https://cdn.example.com/clip.webm?token=123').valid, true);
  assert.equal(validateDirectVideoUrl('').valid, false);
  assert.equal(validateDirectVideoUrl('https://www.youtube.com/watch?v=abc').valid, false);
  assert.equal(validateDirectVideoUrl('not-a-url').valid, false);
  assert.equal(validateDirectVideoUrl('ftp://example.com/vid.mp4').valid, false);
});

test('validateBannerImageUrl accepts https, relative /images paths, and rejects invalid strings', () => {
  assert.equal(validateBannerImageUrl('/images/hero.jpg').valid, true);
  assert.equal(validateBannerImageUrl('https://example.com/banner.jpg').valid, true);
  assert.equal(validateBannerImageUrl('').valid, false);
  assert.equal(validateBannerImageUrl('javascript:alert(1)').valid, false);
});

test('parseSafeCaption extracts optional span highlights without HTML injection', () => {
  const segments = parseSafeCaption('Karahi <span>Aag Par</span> — Fresh');
  assert.deepEqual(segments, [
    { text: 'Karahi ', highlight: false },
    { text: 'Aag Par', highlight: true },
    { text: ' — Fresh', highlight: false },
  ]);
});

test('all 56 menu items, 3 deals, hero, and category fallback images exist in public/images', () => {
  assert.equal(SEED_MENU_ITEMS.length, 56);
  assert.equal(SEED_DEALS.length, 3);

  const checkPublicPath = (urlPath: string | null) => {
    assert.ok(urlPath && urlPath.startsWith('/images/'), `Expected /images/ path, got ${urlPath}`);
    const full = path.join(process.cwd(), 'public', urlPath.slice(1));
    assert.ok(fs.existsSync(full), `Missing extracted image file: ${full}`);
    const stat = fs.statSync(full);
    assert.ok(stat.size > 10 * 1024 && stat.size <= 500 * 1024, `Unexpected image size ${stat.size} for ${urlPath}`);
  };

  checkPublicPath(HERO_IMAGE);
  for (const imgPath of Object.values(CATEGORY_IMAGES)) {
    checkPublicPath(imgPath);
  }
  for (const item of SEED_MENU_ITEMS) {
    assert.equal(item.image_url, `/images/menu/item-${item.id}-${slugifyAssetName(item.name)}.jpg`);
    checkPublicPath(item.image_url);
  }
  for (const deal of SEED_DEALS) {
    assert.equal(deal.image_url, `/images/deals/deal-${deal.id}-${slugifyAssetName(deal.name)}.jpg`);
    checkPublicPath(deal.image_url);
  }
});
