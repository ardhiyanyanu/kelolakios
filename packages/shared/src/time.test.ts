import { expect, it } from 'vitest';
import { shopDay } from './time.js';

it('starts a new day at midnight at the shop, which is 17:00 UTC', () => {
  expect(shopDay('2026-12-24T16:59:59Z')).toBe('2026-12-24');
  expect(shopDay('2026-12-24T17:00:00Z')).toBe('2026-12-25');
});
