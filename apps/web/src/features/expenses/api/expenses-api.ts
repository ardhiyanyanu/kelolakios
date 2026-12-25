import type {
  CreateExpenseCategory,
  CreateExpense,
  DayRange,
  Expense,
  ExpenseCategory,
  VoidInput,
} from '@kelolakios/shared';
import { getJson, postJson, putJson } from '@/lib/http-client';

export const getExpenses = ({ from, to }: DayRange) =>
  getJson<Expense[]>(`/expenses?from=${from}&to=${to}`);

export const createExpense = (expense: CreateExpense) =>
  postJson<void>('/expenses', expense);

/** A purchase is reversed together with its stock. */
export const voidExpense = ({
  expense,
  ...body
}: VoidInput & { expense: Expense }) =>
  postJson<void>(
    `${expense.isPurchase ? '/stock/purchases' : '/expenses'}/${expense.id}/void`,
    body,
  );

export const getCategories = () =>
  getJson<ExpenseCategory[]>('/expenses/categories');

export const createCategory = (category: CreateExpenseCategory) =>
  postJson<void>('/expenses/categories', category);

export const updateCategory = ({ id, name, retired }: CreateExpenseCategory) =>
  putJson<void>(`/expenses/categories/${id}`, { name, retired });
