import {
  type CreateCategory,
  createCategorySchema,
  type CreateGoods,
  createGoodsSchema,
  type CreateService,
  createServiceSchema,
  idSchema,
  type SaveCategory,
  saveCategorySchema,
  type SaveGoods,
  saveGoodsSchema,
  type SaveService,
  saveServiceSchema,
} from '@kelolakios/shared';
import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { Access } from '../../common/access.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { PriceListService } from './price-list.service.js';

@Controller('price-list')
export class PriceListController {
  constructor(private readonly service: PriceListService) {}

  @Access('price-list', 'read')
  @Get()
  get(@TenantId() tenantId: string) {
    return this.service.getPriceList(tenantId);
  }

  @Access('price-list', 'write')
  @Post('categories')
  createCategory(
    @TenantId() tenantId: string,
    @Body({ schema: createCategorySchema }) body: CreateCategory,
  ) {
    return this.service.createCategory(tenantId, body);
  }

  @Access('price-list', 'write')
  @Put('categories/:id')
  updateCategory(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveCategorySchema }) body: SaveCategory,
  ) {
    return this.service.updateCategory(tenantId, id, body);
  }

  @Access('price-list', 'write')
  @Post('goods')
  createGoods(
    @TenantId() tenantId: string,
    @Body({ schema: createGoodsSchema }) body: CreateGoods,
  ) {
    return this.service.createGoods(tenantId, body);
  }

  @Access('price-list', 'write')
  @Put('goods/:id')
  updateGoods(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveGoodsSchema }) body: SaveGoods,
  ) {
    return this.service.updateGoods(tenantId, id, body);
  }

  @Access('price-list', 'write')
  @Post('services')
  createService(
    @TenantId() tenantId: string,
    @Body({ schema: createServiceSchema }) body: CreateService,
  ) {
    return this.service.createService(tenantId, body);
  }

  @Access('price-list', 'write')
  @Put('services/:id')
  updateService(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveServiceSchema }) body: SaveService,
  ) {
    return this.service.updateService(tenantId, id, body);
  }
}
