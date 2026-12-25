import type { CreateExpenseCategory, DayRange } from '@kelolakios/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRefreshAll } from '@/lib/use-refresh-all';
import {
  createCategory,
  createExpense,
  getCategories,
  getExpenses,
  updateCategory,
  voidExpense,
} from '../api/expenses-api';

const queryKey = ['expenses'];

export function useExpenses(range: DayRange) {
  return useQuery({
    queryKey: [...queryKey, 'list', range],
    queryFn: () => getExpenses(range),
  });
}

/** Includes retired categories. */
export function useCategories() {
  return useQuery({
    queryKey: [...queryKey, 'categories'],
    queryFn: getCategories,
  });
}

export function useCreateExpense() {
  return useMutation({ mutationFn: createExpense, onSettled: useRefreshAll() });
}

export function useVoidExpense() {
  return useMutation({ mutationFn: voidExpense, onSettled: useRefreshAll() });
}

export function useSaveCategory(isNew: boolean) {
  return useMutation({
    mutationFn: (category: CreateExpenseCategory) =>
      isNew ? createCategory(category) : updateCategory(category),
    onSettled: useRefreshAll(),
  });
}
