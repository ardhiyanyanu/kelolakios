import { expect, it } from 'vitest';
import { canAccess } from './access.js';

it('lets write include read, and none include nothing', () => {
  expect(canAccess('kasir', 'sales', 'read')).toBe(true);
  expect(canAccess('kasir', 'sales', 'write')).toBe(true);
  expect(canAccess('kasir', 'price-list', 'read')).toBe(true);
  expect(canAccess('kasir', 'price-list', 'write')).toBe(false);
  expect(canAccess('kasir', 'expenses', 'read')).toBe(false);
});
