import assert from 'node:assert/strict';
import test from 'node:test';
import { SEED_CATEGORIES } from '../data/seedData';
import {
  findCategoryBySlug,
  getMenuCategoryPath,
  slugifyCategoryName,
} from './categoryRoutes';

test('slugifyCategoryName produces clean shareable slugs for all seed categories', () => {
  assert.equal(slugifyCategoryName('Nashta'), 'nashta');
  assert.equal(slugifyCategoryName('Paratha'), 'paratha');
  assert.equal(slugifyCategoryName('Salan'), 'salan');
  assert.equal(slugifyCategoryName('Karahi'), 'karahi');
  assert.equal(slugifyCategoryName('Roti & Naan'), 'roti-naan');
  assert.equal(slugifyCategoryName('BBQ'), 'bbq');
  assert.equal(slugifyCategoryName('Fast Food'), 'fast-food');
  assert.equal(slugifyCategoryName('Chai & Drinks'), 'chai-drinks');
  assert.equal(slugifyCategoryName('  Desi   Specials  '), 'desi-specials');
});

test('getMenuCategoryPath maps Sab/empty to /menu and categories to /menu/:slug', () => {
  assert.equal(getMenuCategoryPath(), '/menu');
  assert.equal(getMenuCategoryPath('Sab'), '/menu');
  assert.equal(getMenuCategoryPath('Paratha'), '/menu/paratha');
  assert.equal(getMenuCategoryPath('Karahi'), '/menu/karahi');
  assert.equal(getMenuCategoryPath('Roti & Naan'), '/menu/roti-naan');
  assert.equal(getMenuCategoryPath('Chai & Drinks'), '/menu/chai-drinks');
});

test('findCategoryBySlug resolves matching categories case-insensitively and handles all/unknown', () => {
  const paratha = findCategoryBySlug('paratha', SEED_CATEGORIES);
  assert.equal(paratha?.name, 'Paratha');

  const rotiNaan = findCategoryBySlug('ROTI-NAAN', SEED_CATEGORIES);
  assert.equal(rotiNaan?.name, 'Roti & Naan');

  const karahi = findCategoryBySlug('karahi', SEED_CATEGORIES);
  assert.equal(karahi?.name, 'Karahi');

  const chai = findCategoryBySlug('CHAI-DRINKS', SEED_CATEGORIES);
  assert.equal(chai?.name, 'Chai & Drinks');

  assert.equal(findCategoryBySlug('all', SEED_CATEGORIES), null);
  assert.equal(findCategoryBySlug('non-existent-slug', SEED_CATEGORIES), null);
});
