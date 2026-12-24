import {
  AuthenticationProvider,
  AuthenticationRegistry,
  type AuthenticationResult,
} from '@nestjs/authentication';
import {
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { AuthService } from './auth.service.js';
import { ClerkGateway } from './clerk.gateway.js';

/**
 * Signs a request in with a Clerk session token. Clerk says who the caller
 * is; only users on record get in.
 */
@Injectable()
export class ClerkAuthenticationProvider extends AuthenticationProvider<SignedInUser> {
  private readonly logger = new Logger(ClerkAuthenticationProvider.name);

  constructor(
    private readonly clerk: ClerkGateway,
    private readonly auth: AuthService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  async authenticate(
    context: ExecutionContext,
  ): Promise<AuthenticationResult<SignedInUser> | null> {
    const [scheme, token] =
      this.header(context, 'authorization')?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      return null;
    }

    const clerkUserId = await this.verify(token);
    const user =
      (await this.auth.findByClerkUserId(clerkUserId)) ??
      (await this.firstSignIn(clerkUserId));
    if (!user) {
      throw new ForbiddenException('Akun ini tidak memiliki akses.');
    }
    return { user };
  }

  private async verify(token: string): Promise<string> {
    try {
      return await this.clerk.verifySessionToken(token);
    } catch (error) {
      this.logger.warn(`Refused a session token: ${String(error)}`);
      throw new UnauthorizedException('Sesi tidak valid. Silakan masuk lagi.');
    }
  }

  private async firstSignIn(clerkUserId: string) {
    const email = await this.clerk.findVerifiedEmail(clerkUserId);
    return email ? this.auth.linkByEmail(email, clerkUserId) : undefined;
  }
}
