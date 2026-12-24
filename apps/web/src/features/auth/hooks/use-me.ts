import { useAuth } from '@clerk/react';
import type { Me } from '@kelolakios/shared';
import { useCallback, useEffect, useState } from 'react';
import { getMe } from '../api/get-me';

export type MeState =
  | { status: 'loading' | 'no-access' | 'offline' | 'error' }
  | { status: 'ready'; me: Me };

/** Asks the API who is signed in, and whether this account may enter. */
export function useMe() {
  const { getToken, userId } = useAuth();
  const [state, setState] = useState<MeState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      try {
        const me = await getMe(await getToken(), abort.signal);
        setState(
          me === 'no-access' ? { status: 'no-access' } : { status: 'ready', me },
        );
      } catch {
        if (abort.signal.aborted) return;
        setState({ status: navigator.onLine ? 'error' : 'offline' });
      }
    }
    void load();
    return () => abort.abort();
  }, [getToken, userId, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setAttempt((previous) => previous + 1);
  }, []);

  return { state, retry };
}
