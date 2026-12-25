import { z } from 'zod';
import {
  idSchema,
  nameSchema,
  positiveRupiahSchema,
  type VoidInfo,
} from './common.js';
import { daySchema } from './time.js';

export const saveExpenseCategorySchema = z.object({
  name: nameSchema,
  retired: z.boolean(),
});
export type SaveExpenseCategory = z.infer<typeof saveExpenseCategorySchema>;

export const createExpenseCategorySchema = z.object({
  id: idSchema,
  ...saveExpenseCategorySchema.shape,
});
export type CreateExpenseCategory = z.infer<typeof createExpenseCategorySchema>;

export interface ExpenseCategory extends CreateExpenseCategory {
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
  /** The machine it was paid for, such as toner or a repair. */
  machineId: idSchema.nullable().default(null),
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
  machineId: string | null;
  /** The username. `null`: made before the app recorded it. */
  enteredBy: string | null;
  createdAt: string;
  void: VoidInfo | null;
}
