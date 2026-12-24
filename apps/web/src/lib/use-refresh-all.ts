import { useQueryClient } from '@tanstack/react-query';

/**
 * Loads everything on the screen again. For changes that reach several
 * features, such as a purchase: stock, Expenses and the cash in the drawer.
 */
export function useRefreshAll() {
  const client = useQueryClient();
  return () => client.invalidateQueries();
}
