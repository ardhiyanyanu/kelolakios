import {
  type CreateCategory,
  createCategorySchema,
  type CreateExpense,
  createExpenseSchema,
  type DayRange,
  dayRangeSchema,
  idSchema,
  type SaveCategory,
  saveCategorySchema,
  type VoidInput,
  voidSchema,
} from '@kelolakios/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { ExpensesService } from './expenses.service.js';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly service: ExpensesService) {}

  @Get()
  list(
    @TenantId() tenantId: string,
    @Query({ schema: dayRangeSchema }) range: DayRange,
  ) {
    return this.service.listInRange(tenantId, range);
  }

  @Post()
  create(
    @TenantId() tenantId: string,
    @Body({ schema: createExpenseSchema }) body: CreateExpense,
  ) {
    return this.service.create(tenantId, body);
  }

  @Post(':id/void')
  @HttpCode(200)
  void(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: voidSchema }) body: VoidInput,
  ) {
    return this.service.void(tenantId, id, body);
  }

  @Get('categories')
  listCategories(@TenantId() tenantId: string) {
    return this.service.listCategories(tenantId);
  }

  @Post('categories')
  createCategory(
    @TenantId() tenantId: string,
    @Body({ schema: createCategorySchema }) body: CreateCategory,
  ) {
    return this.service.createCategory(tenantId, body);
  }

  @Put('categories/:id')
  updateCategory(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveCategorySchema }) body: SaveCategory,
  ) {
    return this.service.updateCategory(tenantId, { id, ...body });
  }
}
