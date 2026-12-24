import { z } from 'zod';
import { idSchema, noteSchema, quantitySchema, rupiahSchema } from './common.js';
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

export const voidSaleSchema = z.object({
  id: idSchema,
  reason: noteSchema.min(1, 'Alasan harus diisi.'),
});
export type VoidSale = z.infer<typeof voidSaleSchema>;

export interface SaleLine {
  kind: SaleLineInput['kind'];
  name: string;
  options: ServiceOptions;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface Sale {
  id: string;
  /** The day and a running number, such as 20261224-001. */
  number: string;
  createdAt: string;
  lines: SaleLine[];
  subtotal: number;
  discount: number;
  discountReason: string;
  total: number;
  cashReceived: number;
  change: number;
  void: { reason: string; createdAt: string } | null;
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
