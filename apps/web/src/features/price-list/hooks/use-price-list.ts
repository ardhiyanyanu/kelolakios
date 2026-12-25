import type { Category, Goods, Service } from '@kelolakios/shared';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useRefreshAll } from '@/lib/use-refresh-all';
import {
  createCategory,
  createGoods,
  createService,
  getPriceList,
  updateCategory,
  updateGoods,
  updateService,
} from '../api/price-list-api';

const queryKey = ['price-list'];

/** Includes retired items. */
export function usePriceList() {
  return useQuery({ queryKey, queryFn: getPriceList });
}

export function useSaveCategory(isNew: boolean) {
  return useMutation({
    mutationFn: (category: Category) =>
      isNew ? createCategory(category) : updateCategory(category),
    onSettled: useRefreshAll(),
  });
}

export function useSaveGoods(isNew: boolean) {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (goods: Goods) =>
      isNew ? createGoods(goods) : updateGoods(goods),
    onSuccess: refresh,
  });
}

export function useSaveService(isNew: boolean) {
  const refresh = useRefreshAll();
  return useMutation({
    mutationFn: (service: Service) =>
      isNew ? createService(service) : updateService(service),
    onSuccess: refresh,
  });
}
