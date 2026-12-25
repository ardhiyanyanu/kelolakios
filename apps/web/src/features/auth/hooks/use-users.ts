import { useMutation, useQuery } from '@tanstack/react-query';
import { useRefreshAll } from '@/lib/use-refresh-all';
import {
  createUser,
  getUsers,
  resetPassword,
  setActive,
  setRole,
} from '../api/users-api';

/** With those who are deactivated. */
export function useUsers() {
  return useQuery({ queryKey: ['users'], queryFn: getUsers });
}

export function useCreateUser() {
  return useMutation({ mutationFn: createUser, onSettled: useRefreshAll() });
}

export function useSetRole() {
  return useMutation({ mutationFn: setRole, onSettled: useRefreshAll() });
}

export function useSetActive() {
  return useMutation({ mutationFn: setActive, onSettled: useRefreshAll() });
}

export function useResetPassword() {
  return useMutation({ mutationFn: resetPassword, onSettled: useRefreshAll() });
}
