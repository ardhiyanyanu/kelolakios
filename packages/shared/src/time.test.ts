import { expect, it } from 'vitest';
import { daysOfMonths, moveMonth, shopDay } from './time.js';

it('starts a new day at midnight at the shop, which is 17:00 UTC', () => {
  expect(shopDay('2026-12-24T16:59:59Z')).toBe('2026-12-24');
  expect(shopDay('2026-12-24T17:00:00Z')).toBe('2026-12-25');
});

it('knows the days of months, over the end of a year', () => {
  expect(moveMonth('2027-01', -2)).toBe('2026-11');
  expect(daysOfMonths('2026-11', '2027-02')).toEqual({
    from: '2026-11-01',
    to: '2027-02-28',
  });
});
