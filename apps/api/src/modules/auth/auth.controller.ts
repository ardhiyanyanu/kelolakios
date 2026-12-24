import { type ShopDetails, shopDetailsSchema } from '@kelolakios/shared';
import { CurrentUser } from '@nestjs/authentication';
import { Body, Controller, Get, Put } from '@nestjs/common';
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

  @Get('shop')
  shop(@TenantId() tenantId: string) {
    return this.service.getShopDetails(tenantId);
  }

  @Put('shop')
  saveShop(
    @TenantId() tenantId: string,
    @Body({ schema: shopDetailsSchema }) body: ShopDetails,
  ) {
    return this.service.saveShopDetails(tenantId, body);
  }
}
