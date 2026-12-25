import {
  type AccessLevel,
  type AccessModule,
  canAccess,
  type Role,
} from '@kelolakios/shared';
import { createContext, type ReactNode, useContext } from 'react';

const RoleContext = createContext<Role | null>(null);

export function AccessProvider({
  role,
  children,
}: {
  role: Role;
  children: ReactNode;
}) {
  return <RoleContext value={role}>{children}</RoleContext>;
}

/**
 * Tells what to hide from the signed-in user. The API checks the same rights
 * again, so this only keeps away what would be refused.
 */
export function useAccess() {
  const role = useContext(RoleContext);
  return (module: AccessModule, level: Exclude<AccessLevel, 'none'>) =>
    role !== null && canAccess(role, module, level);
}
