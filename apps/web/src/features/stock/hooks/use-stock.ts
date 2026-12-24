import type { CreateMaterial } from '@kelolakios/shared';
import { useInfiniteQuery, useMutation, useQuery } from '@tanstack/react-query';
import { useRefreshAll } from '@/lib/use-refresh-all';
import {
  adjustStock,
  createMaterial,
  getMovements,
  getStock,
  receivePurchase,
  saveLowLevel,
  startStock,
  updateMaterial,
} from '../api/stock-api';

const queryKey = ['stock'];

/** Goods and Material, with those that are retired. */
export function useStock() {
  return useQuery({ queryKey, queryFn: getStock });
}

export function useStockMovements(itemId: string) {
  return useInfiniteQuery({
    queryKey: [...queryKey, 'movements', itemId],
    queryFn: ({ pageParam }) => getMovements(itemId, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (page) =>
      page.hasMore ? page.movements.at(-1)?.seq : undefined,
  });
}

/** What can be changed about an item. Goods get their name in the price list. */
export interface ItemDetails {
  id: string;
  isNew: boolean;
  /** Only for a Material. */
  material: CreateMaterial | null;
  lowStockLevel: number | null;
}

async function saveItem({ id, isNew, material, lowStockLevel }: ItemDetails) {
  // Both can be sent again safely when the second one fails.
  if (material) await (isNew ? createMaterial : updateMaterial)(material);
  if (!isNew || lowStockLevel !== null) await saveLowLevel(id, lowStockLevel);
}

export function useSaveItem() {
  return useMutation({ mutationFn: saveItem, onSettled: useRefreshAll() });
}

export function useStartStock() {
  return useMutation({ mutationFn: startStock, onSettled: useRefreshAll() });
}

export function useAdjustStock() {
  return useMutation({ mutationFn: adjustStock, onSettled: useRefreshAll() });
}

/** Also records an Expense, which can come out of the drawer. */
export function useReceivePurchase() {
  return useMutation({
    mutationFn: receivePurchase,
    onSettled: useRefreshAll(),
  });
}
