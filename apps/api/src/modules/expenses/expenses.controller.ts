import {
  type CreateExpenseCategory,
  createExpenseCategorySchema,
  type CreateExpense,
  createExpenseSchema,
  type DayRange,
  dayRangeSchema,
  idSchema,
  type SaveExpenseCategory,
  saveExpenseCategorySchema,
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
  Put,
  Query,
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { ExpensesService } from './expenses.service.js';

@Controller('expenses')
export class ExpensesController {
  constructor(private readonly service: ExpensesService) {}

  @Access('expenses', 'read')
  @Get()
  list(
    @TenantId() tenantId: string,
    @Query({ schema: dayRangeSchema }) range: DayRange,
  ) {
    return this.service.listInRange(tenantId, range);
  }

  @Access('expenses', 'write')
  @Post()
  create(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Body({ schema: createExpenseSchema }) body: CreateExpense,
  ) {
    return this.service.create(tenantId, body, user.username);
  }

  @Access('expenses', 'write')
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

  @Access('expenses', 'read')
  @Get('categories')
  listCategories(@TenantId() tenantId: string) {
    return this.service.listCategories(tenantId);
  }

  @Access('expenses', 'write')
  @Post('categories')
  createCategory(
    @TenantId() tenantId: string,
    @Body({ schema: createExpenseCategorySchema }) body: CreateExpenseCategory,
  ) {
    return this.service.createCategory(tenantId, body);
  }

  @Access('expenses', 'write')
  @Put('categories/:id')
  updateCategory(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveExpenseCategorySchema }) body: SaveExpenseCategory,
  ) {
    return this.service.updateCategory(tenantId, { id, ...body });
  }
}
