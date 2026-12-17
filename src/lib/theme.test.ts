import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_THEME, resolveStoredTheme, toggleThemeMode } from './theme.ts';

test('theme defaults to light when unset or invalid', () => {
  assert.equal(DEFAULT_THEME, 'light');
  assert.equal(resolveStoredTheme(null), 'light');
  assert.equal(resolveStoredTheme(undefined), 'light');
  assert.equal(resolveStoredTheme(''), 'light');
  assert.equal(resolveStoredTheme('blue'), 'light');
  assert.equal(resolveStoredTheme('light'), 'light');
  assert.equal(resolveStoredTheme('dark'), 'dark');
});

test('toggleThemeMode switches between light and dark', () => {
  assert.equal(toggleThemeMode('light'), 'dark');
  assert.equal(toggleThemeMode('dark'), 'light');
});
