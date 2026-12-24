import {
  type AdjustStock,
  adjustStockSchema,
  type CreateMaterial,
  createMaterialSchema,
  type CreatePurchase,
  createPurchaseSchema,
  idSchema,
  type SaveLowLevel,
  saveLowLevelSchema,
  type SaveMaterial,
  saveMaterialSchema,
  type StartStock,
  startStockSchema,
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
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { StockService } from './stock.service.js';

@Controller('stock')
export class StockController {
  constructor(private readonly service: StockService) {}

  @Get()
  list(@TenantId() tenantId: string) {
    return this.service.listItems(tenantId);
  }

  @Post('materials')
  createMaterial(
    @TenantId() tenantId: string,
    @Body({ schema: createMaterialSchema }) body: CreateMaterial,
  ) {
    return this.service.createMaterial(tenantId, body);
  }

  @Put('materials/:id')
  updateMaterial(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveMaterialSchema }) body: SaveMaterial,
  ) {
    return this.service.updateMaterial(tenantId, { id, ...body });
  }

  @Put('items/:id/low-level')
  saveLowLevel(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveLowLevelSchema }) body: SaveLowLevel,
  ) {
    return this.service.saveLowLevel(tenantId, id, body.lowStockLevel);
  }

  @Get('items/:id/movements')
  listMovements(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Query('before', new ParseIntPipe({ optional: true })) before?: number,
  ) {
    return this.service.listMovements(tenantId, id, before);
  }

  @Post('items/:id/start')
  @HttpCode(200)
  start(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: startStockSchema }) body: StartStock,
  ) {
    return this.service.start(tenantId, id, body, user.email);
  }

  @Post('items/:id/adjustments')
  @HttpCode(200)
  adjust(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: adjustStockSchema }) body: AdjustStock,
  ) {
    return this.service.adjust(tenantId, id, body, user.email);
  }

  @Post('purchases')
  receive(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Body({ schema: createPurchaseSchema }) body: CreatePurchase,
  ) {
    return this.service.receive(tenantId, body, user.email);
  }

  @Post('purchases/:id/void')
  @HttpCode(200)
  voidPurchase(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: voidSchema }) body: VoidInput,
  ) {
    return this.service.voidPurchase(tenantId, id, body, user.email);
  }
}
