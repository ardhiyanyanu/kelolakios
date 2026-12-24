import { QueryClient } from '@tanstack/react-query';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      // 'always': being offline is an error to show. The default would keep a
      // Sale waiting, and send it later without anyone knowing.
      queries: { networkMode: 'always', retry: 1 },
      mutations: { networkMode: 'always', retry: false },
    },
  });
}
