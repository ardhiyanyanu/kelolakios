import type { Me } from '@kelolakios/shared';
import { getJson, HttpError } from '@/lib/http-client';

/** `no-access`: signed in with Clerk, but the account is not on record. */
export async function getMe(
  token: string | null,
  signal: AbortSignal,
): Promise<Me | 'no-access'> {
  try {
    return await getJson<Me>('/me', token, signal);
  } catch (error) {
    if (error instanceof HttpError && error.status === 403) {
      return 'no-access';
    }
    throw error;
  }
}
