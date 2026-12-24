import type { Goods, Service } from '@kelolakios/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createGoods,
  createService,
  getPriceList,
  updateGoods,
  updateService,
} from '../api/price-list-api';

const queryKey = ['price-list'];

/** Includes retired items. */
export function usePriceList() {
  return useQuery({ queryKey, queryFn: getPriceList });
}

/** Loads the price list again, for example after the API refused a price. */
export function useRefreshPriceList() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey });
}

export function useSaveGoods(isNew: boolean) {
  const refresh = useRefreshPriceList();
  return useMutation({
    mutationFn: (goods: Goods) =>
      isNew ? createGoods(goods) : updateGoods(goods),
    onSuccess: refresh,
  });
}

export function useSaveService(isNew: boolean) {
  const refresh = useRefreshPriceList();
  return useMutation({
    mutationFn: (service: Service) =>
      isNew ? createService(service) : updateService(service),
    onSuccess: refresh,
  });
}
