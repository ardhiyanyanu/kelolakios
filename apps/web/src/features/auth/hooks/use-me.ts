import { useQuery } from '@tanstack/react-query';
import { getMe } from '../api/auth-api';

/** Asks the API who is signed in, and whether this account may enter. */
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    staleTime: Infinity,
    retry: false,
  });
}
