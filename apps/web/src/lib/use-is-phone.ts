import { useSyncExternalStore } from 'react';

/** The same limit as the `md` breakpoint in index.css. */
const PHONE = '(width < 50rem)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia?.(PHONE);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

/**
 * Only for what CSS cannot do, such as a dialog on a phone that is a panel on a
 * PC. Everything else uses `md:`.
 */
export const useIsPhone = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(PHONE).matches ?? false,
  );
