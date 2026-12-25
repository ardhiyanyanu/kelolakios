import { expect, it } from 'vitest';
import { shareDiscount } from './sales.js';

it.each([
  [[10_000, 30_000], 4_000, [9_000, 27_000]],
  // 1.000 does not divide by three: no rupiah is lost.
  [[5_000, 5_000, 5_000], 1_000, [4_667, 4_667, 4_666]],
  [[3_000, 7], 3_007, [0, 0]],
  [[0], 0, [0]],
])('shares a Discount: %j less %i is %j', (lines, discount, expected) => {
  expect(shareDiscount(lines, discount)).toEqual(expected);
});
