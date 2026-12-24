import {
  type CreateGoods,
  createGoodsSchema,
  type CreateService,
  createServiceSchema,
  idSchema,
  type SaveGoods,
  saveGoodsSchema,
  type SaveService,
  saveServiceSchema,
} from '@kelolakios/shared';
import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { PriceListService } from './price-list.service.js';

@Controller('price-list')
export class PriceListController {
  constructor(private readonly service: PriceListService) {}

  @Get()
  get(@TenantId() tenantId: string) {
    return this.service.getPriceList(tenantId);
  }

  @Post('goods')
  createGoods(
    @TenantId() tenantId: string,
    @Body({ schema: createGoodsSchema }) body: CreateGoods,
  ) {
    return this.service.createGoods(tenantId, body);
  }

  @Put('goods/:id')
  updateGoods(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveGoodsSchema }) body: SaveGoods,
  ) {
    return this.service.updateGoods(tenantId, id, body);
  }

  @Post('services')
  createService(
    @TenantId() tenantId: string,
    @Body({ schema: createServiceSchema }) body: CreateService,
  ) {
    return this.service.createService(tenantId, body);
  }

  @Put('services/:id')
  updateService(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveServiceSchema }) body: SaveService,
  ) {
    return this.service.updateService(tenantId, id, body);
  }
}
