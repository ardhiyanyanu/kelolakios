import { z } from 'zod';
import {
  idSchema,
  nameSchema,
  positiveRupiahSchema,
  type VoidInfo,
} from './common.js';
import { daySchema } from './time.js';

export const saveCategorySchema = z.object({
  name: nameSchema,
  retired: z.boolean(),
});
export type SaveCategory = z.infer<typeof saveCategorySchema>;

export const createCategorySchema = z.object({
  id: idSchema,
  ...saveCategorySchema.shape,
});
export type CreateCategory = z.infer<typeof createCategorySchema>;

export interface ExpenseCategory extends CreateCategory {
  /** The one category of stock purchases. It is filled by receiving stock. */
  forPurchases: boolean;
}

/** An Expense that is not a stock purchase. */
export const createExpenseSchema = z.object({
  id: idSchema,
  categoryId: z.uuid('Kategori harus dipilih.'),
  description: z
    .string()
    .trim()
    .min(1, 'Keterangan harus diisi.')
    .max(200, 'Keterangan terlalu panjang.'),
  amount: positiveRupiahSchema,
  /** The day it was paid. Always today when it is paid from the drawer. */
  day: daySchema,
  fromDrawer: z.boolean(),
});
export type CreateExpense = z.infer<typeof createExpenseSchema>;

export interface Expense {
  id: string;
  categoryId: string;
  categoryName: string;
  isPurchase: boolean;
  description: string;
  amount: number;
  day: string;
  fromDrawer: boolean;
  /** The username. `null`: made before the app recorded it. */
  enteredBy: string | null;
  createdAt: string;
  void: VoidInfo | null;
}
