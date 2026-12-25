import {
  type SetPassword,
  setPasswordSchema,
  type ShopDetails,
  shopDetailsSchema,
  type SignIn,
  signInSchema,
} from '@kelolakios/shared';
import {
  CurrentSession,
  CurrentUser,
  Public,
  type SessionRecord,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Post,
  Put,
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { AuthService } from './auth.service.js';

@Controller()
export class AuthController {
  constructor(private readonly service: AuthService) {}

  @Public()
  @Get('sign-in')
  signInInfo(@Headers('host') host?: string) {
    return this.service.getSignInInfo(host);
  }

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  signIn(
    @Headers('host') host: string | undefined,
    @Body({ schema: signInSchema }) body: SignIn,
  ) {
    return this.service.signIn(host, body);
  }

  /** Public, because it also has to work after the session has ended. */
  @Public()
  @Post('sign-out')
  @HttpCode(204)
  signOut() {
    return this.service.signOut();
  }

  @Can.Anyone()
  @Get('me')
  me(@CurrentUser() user: SignedInUser) {
    return this.service.getMe(user);
  }

  @Can.Anyone()
  @Put('me/password')
  @HttpCode(204)
  changePassword(
    @CurrentUser() user: SignedInUser,
    @CurrentSession() session: SessionRecord,
    @Body({ schema: setPasswordSchema }) body: SetPassword,
  ) {
    return this.service.changePassword(user, session.id, body.password);
  }

  @Access('shop', 'read')
  @Get('shop')
  shop(@TenantId() tenantId: string) {
    return this.service.getShopDetails(tenantId);
  }

  @Access('shop', 'write')
  @Put('shop')
  saveShop(
    @TenantId() tenantId: string,
    @Body({ schema: shopDetailsSchema }) body: ShopDetails,
  ) {
    return this.service.saveShopDetails(tenantId, body);
  }
}
