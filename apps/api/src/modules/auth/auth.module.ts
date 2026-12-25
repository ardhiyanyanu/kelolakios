import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { Module } from '@nestjs/common';
import { AccessPolicy } from '../../common/access.js';
import { AuthController } from './auth.controller.js';
import { AuthRepository } from './auth.repository.js';
import { AuthService } from './auth.service.js';
import { SessionAuthenticationProvider } from './session-authentication.provider.js';
import { SessionRepository } from './session.repository.js';
import { TenantsService } from './tenants.service.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

/**
 * Registers two guards for the whole app. The first answers 401 without a
 * session, unless the route is marked @Public(). The second answers 403 when
 * the user's role does not allow what the route states with @Access().
 */
@Module({
  imports: [
    AuthenticationModule.forRoot({
      session: {
        // A device stays signed in while it is used at least every 30 days.
        idleTtl: '30d',
        // Browsers keep a cookie for 400 days at most.
        absoluteTtl: '400d',
        touchInterval: '1h',
      },
    }),
    AuthorizationModule.forRoot(),
  ],
  controllers: [AuthController, UsersController],
  providers: [
    AuthService,
    UsersService,
    TenantsService,
    AuthRepository,
    SessionRepository,
    SessionAuthenticationProvider,
    AccessPolicy,
  ],
  exports: [AuthService],
})
export class AuthModule {}
