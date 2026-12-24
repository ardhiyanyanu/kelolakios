import {
  type CreateSale,
  createSaleSchema,
  daySchema,
  idSchema,
  type VoidSale,
  voidSaleSchema,
} from '@kelolakios/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { SalesService } from './sales.service.js';

@Controller('sales')
export class SalesController {
  constructor(private readonly service: SalesService) {}

  @Get()
  listByDay(
    @TenantId() tenantId: string,
    @Query('day', { schema: daySchema }) day: string,
  ) {
    return this.service.listByDay(tenantId, day);
  }

  @Post()
  create(
    @TenantId() tenantId: string,
    @Body({ schema: createSaleSchema }) body: CreateSale,
  ) {
    return this.service.create(tenantId, body);
  }

  @Post(':id/void')
  @HttpCode(200)
  void(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: voidSaleSchema }) body: VoidSale,
  ) {
    return this.service.void(tenantId, id, body);
  }
}
