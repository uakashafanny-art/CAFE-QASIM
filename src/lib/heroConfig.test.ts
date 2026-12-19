import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_HERO_CHIPS,
  DEFAULT_MARQUEE_TEXT,
  isHeroColumnMissingError,
  resolveHeroChips,
  resolveHeroImage,
  resolveHeroSubtitle,
  resolveMarqueeText,
} from './heroConfig';

test('resolveHeroImage returns default hero.jpg when empty or unsafe', () => {
  assert.equal(resolveHeroImage(null), '/images/hero.jpg');
  assert.equal(resolveHeroImage({ hero_image_url: '   ' }), '/images/hero.jpg');
  assert.equal(resolveHeroImage({ hero_image_url: 'javascript:alert(1)' }), '/images/hero.jpg');
  assert.equal(
    resolveHeroImage({ hero_image_url: 'https://cdn.example.com/hero.jpg' }),
    'https://cdn.example.com/hero.jpg'
  );
  assert.equal(
    resolveHeroImage({ hero_image_url: 'data:image/jpeg;base64,abc123' }),
    'data:image/jpeg;base64,abc123'
  );
});

test('resolveHeroSubtitle falls back to address and timings when unset', () => {
  assert.equal(
    resolveHeroSubtitle({
      address: 'Sadiqabad',
      timings_text: '4:00 - 12:00',
      hero_subtitle: null,
    }),
    'Sadiqabad • 4:00 - 12:00'
  );
  assert.equal(
    resolveHeroSubtitle({
      address: 'Sadiqabad',
      timings_text: '4:00 - 12:00',
      hero_subtitle: 'Fresh Karahi Everyday',
    }),
    'Fresh Karahi Everyday'
  );
});

test('resolveHeroChips trims, caps at 3, and falls back to defaults', () => {
  assert.deepEqual(resolveHeroChips(undefined), DEFAULT_HERO_CHIPS);
  assert.deepEqual(resolveHeroChips({ hero_chips: ['  ', ''] }), DEFAULT_HERO_CHIPS);
  assert.deepEqual(
    resolveHeroChips({ hero_chips: [' Special Karahi ', 'BBQ', 'Chai', 'Extra'] }),
    ['Special Karahi', 'BBQ', 'Chai']
  );
});

test('resolveMarqueeText returns default strip or appends separator', () => {
  assert.equal(resolveMarqueeText({ marquee_text: '' }), DEFAULT_MARQUEE_TEXT);
  assert.equal(resolveMarqueeText({ marquee_text: 'Weekend Deal Rs 1,500' }), 'Weekend Deal Rs 1,500  •  ');
});

test('isHeroColumnMissingError detects PostgREST missing optional hero columns', () => {
  assert.equal(
    isHeroColumnMissingError({
      code: 'PGRST204',
      message: "Could not find the 'hero_image_url' column of 'settings' in the schema cache",
    }),
    true
  );
  assert.equal(isHeroColumnMissingError({ code: '42501', message: 'permission denied' }), false);
});
