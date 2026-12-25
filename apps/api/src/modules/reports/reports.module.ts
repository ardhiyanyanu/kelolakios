import { Module } from '@nestjs/common';
import { CashSessionModule } from '../cash-session/cash-session.module.js';
import { DesignJobsModule } from '../design-jobs/design-jobs.module.js';
import { ExpensesModule } from '../expenses/expenses.module.js';
import { MachinesModule } from '../machines/machines.module.js';
import { SalesModule } from '../sales/sales.module.js';
import { StockModule } from '../stock/stock.module.js';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';

@Module({
  imports: [
    SalesModule,
    DesignJobsModule,
    ExpensesModule,
    CashSessionModule,
    StockModule,
    MachinesModule,
  ],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
