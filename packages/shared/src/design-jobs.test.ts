import { describe, expect, it } from 'vitest';
import {
  calculateJobMoney,
  createDesignJobSchema,
  whyNotMove,
} from './design-jobs.js';

const job = (...paid: number[]) => ({
  status: 'ordered' as const,
  price: 200_000,
  downPaymentPercent: 50,
  payments: paid.map((amount) => ({ amount, void: null as unknown })),
});

describe('calculateJobMoney', () => {
  it.each([
    ['only part of the Down Payment', [50_000], 0],
    ['exactly the Down Payment', [100_000], 0],
    ['more than the Down Payment', [100_000, 50_000], 50_000],
    ['everything', [200_000], 100_000],
  ])('refunds what is above the Down Payment: %s', (_, paid, refund) => {
    expect(calculateJobMoney(job(...paid)).refundIfCancelled).toBe(refund);
  });

  it('leaves out voided Payments, and rounds the Down Payment up', () => {
    const { payments, ...rest } = job(60_000, 40_000);
    payments[0]!.void = {};

    expect(calculateJobMoney({ ...rest, payments, price: 100_001 })).toEqual({
      paid: 40_000,
      remaining: 60_001,
      downPayment: 50_001,
      refundIfCancelled: 0,
    });
  });
});

describe('whyNotMove', () => {
  it.each([
    [50_000, 'designing', 'needs-down-payment'],
    [100_000, 'designing', undefined],
    [199_999, 'completed', 'needs-full-payment'],
    [200_000, 'completed', undefined],
  ] as const)('with Rp%i paid, to %s: %s', (paid, to, reason) => {
    expect(whyNotMove(job(paid), to)).toBe(reason);
  });

  it('lets a job go back, but not after it is finished', () => {
    expect(
      whyNotMove({ ...job(100_000), status: 'waiting-for-approval' }, 'designing'),
    ).toBeUndefined();
    expect(
      whyNotMove({ ...job(200_000), status: 'completed' }, 'production'),
    ).toBe('finished');
  });
});

it('accepts only web addresses as the file link', () => {
  const input = {
    id: crypto.randomUUID(),
    customerName: 'Budi',
    phone: '0812',
    description: '',
    price: 1,
    dueDate: '2026-12-31',
  };
  const accepts = (fileLink: string) =>
    createDesignJobSchema.safeParse({ ...input, fileLink }).success;

  expect(accepts('')).toBe(true);
  expect(accepts('https://drive.google.com/x')).toBe(true);
  expect(accepts('javascript:alert(1)')).toBe(false);
});
