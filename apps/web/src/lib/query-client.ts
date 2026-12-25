import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { HttpError } from './http-client';

/** `onSignedOut` runs when the API says that the session has ended. */
export function createQueryClient(onSignedOut?: () => void) {
  const onError = (error: unknown) => {
    if (error instanceof HttpError && error.status === 401) onSignedOut?.();
  };
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      // 'always': being offline is an error to show. The default would keep a
      // Sale waiting, and send it later without anyone knowing.
      queries: { networkMode: 'always', retry: retryOnce },
      mutations: { networkMode: 'always', retry: false },
    },
  });
}

/** A refusal stays a refusal. */
function retryOnce(failures: number, error: unknown) {
  const isRefusal =
    error instanceof HttpError && error.status >= 400 && error.status < 500;
  return failures < 1 && !isRefusal;
}
