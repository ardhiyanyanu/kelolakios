import { type DayRange, dayRangeSchema, monthSchema } from '@kelolakios/shared';
import { Controller, Get, Query } from '@nestjs/common';
import { Access } from '../../common/access.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Access('reports', 'read')
  @Get('profit-loss')
  profitLoss(
    @TenantId() tenantId: string,
    @Query({ schema: dayRangeSchema }) range: DayRange,
  ) {
    return this.service.profitLoss(tenantId, range);
  }

  @Access('reports', 'read')
  @Get('daily-sales')
  dailySales(
    @TenantId() tenantId: string,
    @Query({ schema: dayRangeSchema }) range: DayRange,
  ) {
    return this.service.dailySales(tenantId, range);
  }

  @Access('reports', 'read')
  @Get('machines')
  machines(
    @TenantId() tenantId: string,
    @Query('month', { schema: monthSchema }) month: string,
  ) {
    return this.service.machines(tenantId, month);
  }
}
