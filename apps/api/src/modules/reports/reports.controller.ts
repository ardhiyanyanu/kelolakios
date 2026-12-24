import { type DayRange, dayRangeSchema } from '@kelolakios/shared';
import { Controller, Get, Query } from '@nestjs/common';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get('profit-loss')
  profitLoss(
    @TenantId() tenantId: string,
    @Query({ schema: dayRangeSchema }) range: DayRange,
  ) {
    return this.service.profitLoss(tenantId, range);
  }

  @Get('daily-sales')
  dailySales(
    @TenantId() tenantId: string,
    @Query({ schema: dayRangeSchema }) range: DayRange,
  ) {
    return this.service.dailySales(tenantId, range);
  }
}
