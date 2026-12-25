import { z } from 'zod';
import {
  idSchema,
  noteSchema,
  quantitySchema,
  rupiahSchema,
  type VoidInfo,
} from './common.js';
import type { MachineClicks } from './machines.js';
import type { ServiceOptions } from './price-list.js';

const saleLineInputSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('goods'),
    goodsId: idSchema,
    quantity: quantitySchema,
  }),
  z.object({
    kind: z.literal('service'),
    serviceId: idSchema,
    variantId: idSchema,
    quantity: quantitySchema,
  }),
]);
export type SaleLineInput = z.infer<typeof saleLineInputSchema>;

export const createSaleSchema = z.object({
  id: idSchema,
  lines: z.array(saleLineInputSchema).min(1, 'Pesanan masih kosong.').max(100),
  discount: rupiahSchema,
  discountReason: noteSchema,
  cashReceived: rupiahSchema,
  /** The total the customer was told. Refused when the prices have changed. */
  total: z.number().int().min(0),
});
export type CreateSale = z.infer<typeof createSaleSchema>;

export interface SaleLine {
  kind: SaleLineInput['kind'];
  name: string;
  options: ServiceOptions;
  quantity: number;
  unitPrice: number;
  total: number;
  /** With the clicks of the whole line. `null`: no machine is known. */
  machine: MachineClicks | null;
}

export interface Sale {
  id: string;
  /** The day and a running number, such as 20261224-001. */
  number: string;
  /** The username. `null`: made before the app recorded it. */
  enteredBy: string | null;
  createdAt: string;
  lines: SaleLine[];
  subtotal: number;
  discount: number;
  discountReason: string;
  total: number;
  cashReceived: number;
  change: number;
  void: VoidInfo | null;
}

export interface SaleTotals {
  subtotal: number;
  total: number;
  /** Negative when the cash received is not enough. */
  change: number;
}

export function calculateSaleTotals(
  lineTotals: number[],
  discount: number,
  cashReceived: number,
): SaleTotals {
  const subtotal = lineTotals.reduce((sum, total) => sum + total, 0);
  const total = subtotal - discount;
  return { subtotal, total, change: cashReceived - total };
}

/**
 * What each line brings in after its share of the Discount, by price. Together
 * they are exactly the total of the Sale.
 */
export function shareDiscount(lineTotals: number[], discount: number): number[] {
  const subtotal = lineTotals.reduce((sum, total) => sum + total, 0);
  if (subtotal === 0) return lineTotals;
  let reached = 0n;
  let given = 0n;
  return lineTotals.map((total) => {
    reached += BigInt(total);
    // Rounding the running sum, not each share, loses no rupiah.
    const upToHere = (reached * BigInt(discount)) / BigInt(subtotal);
    const share = upToHere - given;
    given = upToHere;
    return total - Number(share);
  });
}
