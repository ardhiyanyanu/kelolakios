import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { SignedInUser } from './signed-in-user.js';

/**
 * The Tenant of the signed-in user. Controllers take the Tenant ID only from
 * here, never from the request body, query or address.
 */
export const TenantId = createParamDecorator(
  (_: unknown, context: ExecutionContext): string => {
    const { user } = context
      .switchToHttp()
      .getRequest<{ user?: SignedInUser }>();
    // Only a route marked @Public() gets here without a user.
    if (!user) {
      throw new Error('@TenantId() needs a signed-in user');
    }
    return user.tenantId;
  },
);
