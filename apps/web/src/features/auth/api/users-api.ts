import type {
  CreateUser,
  SetActive,
  SetPassword,
  SetRole,
  TenantUser,
} from '@kelolakios/shared';
import { getJson, postJson, putJson } from '@/lib/http-client';

export const getUsers = () => getJson<TenantUser[]>('/users');

export const createUser = (user: CreateUser) =>
  postJson<TenantUser>('/users', user);

export const setRole = ({ id, ...body }: SetRole & { id: string }) =>
  putJson<void>(`/users/${id}/role`, body);

export const setActive = ({ id, ...body }: SetActive & { id: string }) =>
  putJson<void>(`/users/${id}/active`, body);

export const resetPassword = ({ id, ...body }: SetPassword & { id: string }) =>
  putJson<void>(`/users/${id}/password`, body);
