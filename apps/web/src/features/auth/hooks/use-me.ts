import type { Me } from '@kelolakios/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  changePassword,
  getMe,
  getSignInInfo,
  signIn,
  signOut,
} from '../api/auth-api';

const queryKey = ['me'];

/**
 * Who is signed in, or `null`. Asked again when the user comes back to the
 * app, because another tab may have signed in as someone else.
 */
export function useMe() {
  return useQuery({ queryKey, queryFn: getMe });
}

/** Shows the sign-in page, for when the API says that the session has ended. */
export function useForgetMe() {
  const client = useQueryClient();
  return () => client.setQueryData<Me | null>(queryKey, null);
}

/** The shop at this address. */
export function useSignInInfo() {
  return useQuery({ queryKey: ['sign-in-info'], queryFn: getSignInInfo });
}

export function useSignIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: signIn,
    onSuccess: (me) => client.setQueryData<Me | null>(queryKey, me),
  });
}

export function useSignOut() {
  return useMutation({ mutationFn: signOut, onSuccess: useForgetMe() });
}

export function useChangePassword() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: changePassword,
    // Also after an error: the usual reason is that it has changed already.
    onSettled: () => client.invalidateQueries({ queryKey }),
  });
}
