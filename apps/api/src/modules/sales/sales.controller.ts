import {
  type CreateSale,
  createSaleSchema,
  daySchema,
  idSchema,
  type VoidInput,
  voidSchema,
} from '@kelolakios/shared';
import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { SalesService } from './sales.service.js';

@Controller('sales')
export class SalesController {
  constructor(private readonly service: SalesService) {}

  @Access('sales', 'read')
  @Get()
  listByDay(
    @TenantId() tenantId: string,
    @Query('day', { schema: daySchema }) day: string,
  ) {
    return this.service.listByDay(tenantId, day);
  }

  @Access('sales', 'write')
  @Post()
  create(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Body({ schema: createSaleSchema }) body: CreateSale,
  ) {
    return this.service.create(tenantId, body, user.username);
  }

  @Access('sales', 'write')
  @Post(':id/void')
  @HttpCode(200)
  void(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: voidSchema }) body: VoidInput,
  ) {
    return this.service.void(tenantId, id, body, user.username);
  }
}
