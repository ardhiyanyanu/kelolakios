import { AuthenticationModule } from '@nestjs/authentication';
import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { ClerkAuthenticationProvider } from './clerk-authentication.provider.js';
import { ClerkGateway } from './clerk.gateway.js';

/**
 * Registers the sign-in guard for the whole app: every route answers 401
 * without a session, unless it is marked @Public().
 */
@Module({
  // Clerk issues and refreshes the sessions, so the API configures none.
  imports: [AuthenticationModule.forRoot()],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthRepository,
    ClerkGateway,
    ClerkAuthenticationProvider,
  ],
  exports: [AuthService],
})
export class AuthModule {}
