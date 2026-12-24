import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRefreshCashSession } from '@/features/cash-session';
import { useRefreshPriceList } from '@/features/price-list';
import { createSale, getSales, voidSale } from '../api/sales-api';

const queryKey = ['sales'];

export function useSales(day: string) {
  return useQuery({ queryKey: [...queryKey, day], queryFn: () => getSales(day) });
}

/** The Sales of a day and the cash in the drawer change together. */
function useRefreshAfterSale() {
  const client = useQueryClient();
  const refreshCashSession = useRefreshCashSession();
  return () => {
    void client.invalidateQueries({ queryKey });
    void refreshCashSession();
  };
}

export function useCreateSale() {
  const refreshPriceList = useRefreshPriceList();
  return useMutation({
    mutationFn: createSale,
    // Also after an error: the Sale may be saved although no answer came.
    onSettled: useRefreshAfterSale(),
    // The usual reason for a refusal is a price that has changed.
    onError: () => void refreshPriceList(),
  });
}

export function useVoidSale() {
  return useMutation({ mutationFn: voidSale, onSettled: useRefreshAfterSale() });
}
