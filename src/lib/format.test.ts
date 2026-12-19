import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PKT_TIMEZONE,
  formatPktDate,
  formatPktDateTime,
  formatPktTime,
  formatPktTimeWithSeconds,
  getPktDayRangeIso,
  toPktBusinessDate,
} from './format';

test('PKT timezone constant is Asia/Karachi', () => {
  assert.equal(PKT_TIMEZONE, 'Asia/Karachi');
});

test('toPktBusinessDate rolls over midnight accurately at UTC+5', () => {
  // 2026-12-18 18:59 UTC == 2026-12-18 23:59 PKT
  assert.equal(toPktBusinessDate('2026-12-18T18:59:00Z'), '2026-12-18');
  // 2026-12-18 19:00 UTC == 2026-12-19 00:00 PKT (next day in Pakistan!)
  assert.equal(toPktBusinessDate('2026-12-18T19:00:00Z'), '2026-12-19');
  // 2026-12-18 20:30 UTC == 2026-12-19 01:30 AM PKT
  assert.equal(toPktBusinessDate('2026-12-18T20:30:00Z'), '2026-12-19');
});

test('formatPktDateTime includes uppercase AM/PM and explicit PKT label', () => {
  const formatted = formatPktDateTime('2026-12-18T20:30:00Z');
  assert.match(formatted, /19 Dec 2026/i);
  assert.match(formatted, /01:30 AM PKT/);
});

test('formatPktDate, formatPktTime, and formatPktTimeWithSeconds use Asia/Karachi', () => {
  assert.equal(formatPktDate('2026-12-18T20:30:00Z'), '19 Dec 2026');
  assert.equal(formatPktTime('2026-12-18T20:30:00Z'), '01:30 AM');
  assert.equal(formatPktTimeWithSeconds(new Date('2026-12-18T20:30:45Z')), '01:30:45 AM PKT');
});

test('getPktDayRangeIso produces exact +05:00 UTC ISO bounds', () => {
  const range = getPktDayRangeIso('2026-12-19');
  assert.ok(range);
  assert.equal(range.startIso, '2026-12-18T19:00:00.000Z');
  assert.equal(range.endIso, '2026-12-19T18:59:59.999Z');
});
