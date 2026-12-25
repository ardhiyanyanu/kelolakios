import {
  type AccessLevel,
  type AccessModule,
  canAccess,
} from '@kelolakios/shared';
import { Can, Policy } from '@nestjs/authorization';
import type { SignedInUser } from './signed-in-user.js';

/** The one access check of the API. The rights are in `packages/shared`. */
@Policy()
export class AccessPolicy {
  use(
    user: SignedInUser | null,
    module: AccessModule,
    level: Exclude<AccessLevel, 'none'>,
  ): boolean {
    return (
      user !== null &&
      !user.mustChangePassword &&
      canAccess(user.role, module, level)
    );
  }
}

/**
 * States what a route needs. A route without this is refused, unless it is
 * marked @Public() or @Can.Anyone().
 */
export const Access = (
  module: AccessModule,
  level: Exclude<AccessLevel, 'none'>,
) => Can(AccessPolicy, 'use', () => [module, level]);
