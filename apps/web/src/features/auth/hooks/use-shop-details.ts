import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getShopDetails, saveShopDetails } from '../api/auth-api';

const queryKey = ['shop-details'];

export function useShopDetails() {
  return useQuery({ queryKey, queryFn: getShopDetails });
}

export function useSaveShopDetails() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: saveShopDetails,
    onSuccess: (saved) => client.setQueryData(queryKey, saved),
  });
}
