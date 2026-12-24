import type { Me, ShopDetails } from '@kelolakios/shared';
import { getJson, HttpError, putJson } from '@/lib/http-client';

/** `no-access`: signed in with Clerk, but the account is not on record. */
export async function getMe(): Promise<Me | 'no-access'> {
  try {
    return await getJson<Me>('/me');
  } catch (error) {
    if (error instanceof HttpError && error.status === 403) {
      return 'no-access';
    }
    throw error;
  }
}

export const getShopDetails = () => getJson<ShopDetails>('/shop');

export const saveShopDetails = (details: ShopDetails) =>
  putJson<ShopDetails>('/shop', details);
