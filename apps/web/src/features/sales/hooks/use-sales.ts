import { useMutation, useQuery } from '@tanstack/react-query';
import { useRefreshAll } from '@/lib/use-refresh-all';
import { createSale, getSales, voidSale } from '../api/sales-api';

const queryKey = ['sales'];

export function useSales(day: string) {
  return useQuery({ queryKey: [...queryKey, day], queryFn: () => getSales(day) });
}

/** A Sale also changes the stock and the cash in the drawer. */
export function useCreateSale() {
  return useMutation({
    mutationFn: createSale,
    // Also after an error: the Sale may be saved although no answer came, and
    // the usual reason for a refusal is a price that has changed.
    onSettled: useRefreshAll(),
  });
}

export function useVoidSale() {
  return useMutation({ mutationFn: voidSale, onSettled: useRefreshAll() });
}
