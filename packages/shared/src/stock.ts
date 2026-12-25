import { z } from 'zod';
import {
  idSchema,
  nameSchema,
  noteSchema,
  positiveRupiahSchema,
  quantitySchema,
  reasonSchema,
} from './common.js';

const MAX_STOCK = 1_000_000;

export const saveMaterialSchema = z.object({
  name: nameSchema,
  /** What is counted, such as "lembar". */
  unit: z
    .string()
    .trim()
    .min(1, 'Satuan harus diisi.')
    .max(20, 'Satuan terlalu panjang.'),
  retired: z.boolean(),
});
export type SaveMaterial = z.infer<typeof saveMaterialSchema>;

export const createMaterialSchema = z.object({
  id: idSchema,
  ...saveMaterialSchema.shape,
});
export type CreateMaterial = z.infer<typeof createMaterialSchema>;

const countSchema = z
  .number('Jumlah harus diisi.')
  .int('Jumlah harus bilangan bulat.')
  .min(0, 'Jumlah tidak boleh negatif.')
  .max(MAX_STOCK, 'Jumlah terlalu besar.');

/** `null`: no warning. */
export const saveLowLevelSchema = z.object({
  lowStockLevel: countSchema.nullable(),
});
export type SaveLowLevel = z.infer<typeof saveLowLevelSchema>;

/** What was counted by hand when the app started to track this item. */
export const startStockSchema = z.object({
  id: idSchema,
  quantity: countSchema,
});
export type StartStock = z.infer<typeof startStockSchema>;

export const adjustStockSchema = z.object({
  id: idSchema,
  /** Negative when stock is taken off. */
  change: z
    .number()
    .int('Jumlah harus bilangan bulat.')
    .min(-MAX_STOCK, 'Jumlah terlalu besar.')
    .max(MAX_STOCK, 'Jumlah terlalu besar.')
    .refine((change) => change !== 0, { message: 'Jumlah harus diisi.' }),
  reason: reasonSchema,
});
export type AdjustStock = z.infer<typeof adjustStockSchema>;

/** Purchased stock that was received. The amounts together are the Expense. */
export const createPurchaseSchema = z.object({
  id: idSchema,
  lines: z
    .array(
      z.object({
        itemId: idSchema,
        quantity: quantitySchema,
        /** What was paid for this line. Gives the cost of one sheet. */
        amount: positiveRupiahSchema,
      }),
    )
    .min(1, 'Isi paling sedikit satu barang.')
    .max(50)
    .refine(
      (lines) => new Set(lines.map((l) => l.itemId)).size === lines.length,
      { message: 'Ada barang yang sama.' },
    ),
  note: noteSchema,
  fromDrawer: z.boolean(),
});
export type CreatePurchase = z.infer<typeof createPurchaseSchema>;

/** Goods are sold; Material is used up by Services. */
export type StockKind = 'goods' | 'material';

export interface StockItem {
  id: string;
  kind: StockKind;
  name: string;
  unit: string;
  retired: boolean;
  /** Below zero when more was sold than the app knew of. */
  quantity: number;
  /** `false`: the quantity means nothing until the starting stock is entered. */
  started: boolean;
  lowStockLevel: number | null;
}

export type StockMovementKind =
  | 'start'
  | 'adjustment'
  | 'purchase'
  | 'purchase-void'
  | 'sale'
  | 'sale-void'
  | 'waste'
  | 'waste-void';

export interface StockMovement {
  id: string;
  /** Rises with every movement. The place in the history. */
  seq: number;
  kind: StockMovementKind;
  change: number;
  reason: string;
  /** The username. `null`: made before the app recorded it. */
  enteredBy: string | null;
  createdAt: string;
}

/** Response of GET /stock/items/:id/movements, newest first. */
export interface StockMovementPage {
  movements: StockMovement[];
  hasMore: boolean;
}

/** Stock has reached its low-stock level. */
export function isLow(
  item: Pick<StockItem, 'started' | 'retired' | 'quantity' | 'lowStockLevel'>,
): boolean {
  return (
    item.started &&
    !item.retired &&
    item.lowStockLevel !== null &&
    item.quantity <= item.lowStockLevel
  );
}
