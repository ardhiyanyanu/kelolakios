import {
  AuthenticationRegistry,
  type AuthenticationResult,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import { type ExecutionContext, Injectable } from '@nestjs/common';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { AuthService } from './auth.service.js';

/**
 * Signs a request in with the session cookie, on the addresses of the user's
 * own Tenant only. Loads the user each time, so that a change works at once.
 */
@Injectable()
export class SessionAuthenticationProvider extends SessionCookieProvider<SignedInUser> {
  constructor(
    private readonly auth: AuthService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  override async authenticate(
    context: ExecutionContext,
  ): Promise<AuthenticationResult<SignedInUser, SessionRecord> | null> {
    const result = await super.authenticate(context);
    if (!result) return null;
    const tenant = await this.auth.findTenant(this.header(context, 'host'));
    return tenant?.id === result.user.tenantId ? result : null;
  }

  protected validate(session: SessionRecord) {
    return this.auth.findSignedInUser(session.userId);
  }
}
