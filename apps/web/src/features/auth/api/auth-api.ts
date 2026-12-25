import type { Me, ShopDetails, SignIn, SignInInfo } from '@kelolakios/shared';
import { getJson, HttpError, postJson, putJson } from '@/lib/http-client';

/** `null`: nobody is signed in on this device, at this address. */
export const getMe = () => nullWhenRefused(getJson<Me>('/me'));

export const getSignInInfo = () => getJson<SignInInfo>('/sign-in');

/** `null`: the username or the password is wrong, or the username is locked. */
export const signIn = (input: SignIn) =>
  nullWhenRefused(postJson<Me>('/sign-in', input));

export const signOut = () => postJson<void>('/sign-out', {});

export const changePassword = (password: string) =>
  putJson<void>('/me/password', { password });

export const getShopDetails = () => getJson<ShopDetails>('/shop');

export const saveShopDetails = (details: ShopDetails) =>
  putJson<ShopDetails>('/shop', details);

async function nullWhenRefused<T>(answer: Promise<T>): Promise<T | null> {
  try {
    return await answer;
  } catch (error) {
    if (error instanceof HttpError && error.status === 401) return null;
    throw error;
  }
}
