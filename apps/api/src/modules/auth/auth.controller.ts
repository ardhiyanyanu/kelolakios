import { CurrentUser } from '@nestjs/authentication';
import { Controller, Get } from '@nestjs/common';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { AuthService } from './auth.service.js';

@Controller()
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Get('me')
  me(@TenantId() tenantId: string, @CurrentUser() user: SignedInUser) {
    return this.service.getMe(tenantId, user.id);
  }

  @Get('users')
  users(@TenantId() tenantId: string) {
    return this.service.listUsers(tenantId);
  }
}
