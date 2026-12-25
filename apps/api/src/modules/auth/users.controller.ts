import {
  type CreateUser,
  createUserSchema,
  idSchema,
  type SetActive,
  setActiveSchema,
  type SetPassword,
  setPasswordSchema,
  type SetRole,
  setRoleSchema,
} from '@kelolakios/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly service: UsersService) {}

  @Access('users', 'read')
  @Get()
  list(@TenantId() tenantId: string) {
    return this.service.list(tenantId);
  }

  @Access('users', 'write')
  @Post()
  create(
    @TenantId() tenantId: string,
    @Body({ schema: createUserSchema }) body: CreateUser,
  ) {
    return this.service.create(tenantId, body);
  }

  @Access('users', 'write')
  @Put(':id/role')
  @HttpCode(204)
  setRole(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: setRoleSchema }) body: SetRole,
  ) {
    return this.service.change(tenantId, id, body);
  }

  @Access('users', 'write')
  @Put(':id/active')
  @HttpCode(204)
  setActive(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: setActiveSchema }) body: SetActive,
  ) {
    return this.service.change(tenantId, id, body);
  }

  /** Sets a temporary password. */
  @Access('users', 'write')
  @Put(':id/password')
  @HttpCode(204)
  resetPassword(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: setPasswordSchema }) body: SetPassword,
  ) {
    return this.service.resetPassword(tenantId, id, body.password);
  }
}
