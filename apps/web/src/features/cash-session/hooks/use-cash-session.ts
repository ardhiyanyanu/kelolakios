import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  closeCashSession,
  createCashEntry,
  getClosedCashSessions,
  getCurrentCashSession,
  openCashSession,
} from '../api/cash-session-api';

const queryKey = ['cash-session'];

/** The open session, if there is one. */
export function useCurrentCashSession() {
  return useQuery({
    queryKey: [...queryKey, 'current'],
    queryFn: getCurrentCashSession,
  });
}

export function useClosedCashSessions() {
  return useInfiniteQuery({
    queryKey: [...queryKey, 'closed'],
    queryFn: ({ pageParam }) => getClosedCashSessions(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) =>
      page.hasMore ? page.sessions.at(-1)?.openedAt : undefined,
  });
}

/** Other features call this after they change the cash in the drawer. */
export function useRefreshCashSession() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey });
}

export function useOpenCashSession() {
  return useMutation({
    mutationFn: openCashSession,
    // Also after an error: the session may be open already.
    onSettled: useRefreshCashSession(),
  });
}

export function useCloseCashSession() {
  return useMutation({
    mutationFn: closeCashSession,
    onSettled: useRefreshCashSession(),
  });
}

export function useCreateCashEntry() {
  return useMutation({
    mutationFn: createCashEntry,
    onSettled: useRefreshCashSession(),
  });
}
