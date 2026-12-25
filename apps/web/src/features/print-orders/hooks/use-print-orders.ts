import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deletePrintOrder,
  getPrintOrder,
  getPrintOrders,
  movePrintOrder,
} from '../api/print-orders-api';

export { printFileUrl } from '../api/print-orders-api';

const queryKey = ['print-orders'];
/** Customers send orders at any moment. */
const REFRESH_MS = 10_000;

export function usePrintOrders(enabled = true) {
  return useQuery({
    queryKey: [...queryKey, 'list'],
    queryFn: getPrintOrders,
    refetchInterval: REFRESH_MS,
    enabled,
  });
}

/** How many orders wait. For the menu, so it is loaded on every screen. */
export function useWaitingPrintOrders(enabled: boolean): number {
  const { data = [] } = usePrintOrders(enabled);
  return data.filter((order) => order.status === 'waiting').length;
}

export function usePrintOrder(id: string) {
  return useQuery({
    queryKey: [...queryKey, 'one', id],
    queryFn: () => getPrintOrder(id),
  });
}

function useRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey });
}

export function useMovePrintOrder() {
  return useMutation({ mutationFn: movePrintOrder, onSettled: useRefresh() });
}

export function useDeletePrintOrder() {
  return useMutation({ mutationFn: deletePrintOrder, onSettled: useRefresh() });
}
