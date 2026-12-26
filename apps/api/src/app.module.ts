import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { validationPipe } from './common/validation.pipe.js';
import { DatabaseModule } from './db/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CashSessionModule } from './modules/cash-session/cash-session.module.js';
import { DesignJobsModule } from './modules/design-jobs/design-jobs.module.js';
import { ExpensesModule } from './modules/expenses/expenses.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MachinesModule } from './modules/machines/machines.module.js';
import { PriceListModule } from './modules/price-list/price-list.module.js';
import { PrintOrdersModule } from './modules/print-orders/print-orders.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { SalesModule } from './modules/sales/sales.module.js';
import { StockModule } from './modules/stock/stock.module.js';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    HealthModule,
    CashSessionModule,
    ExpensesModule,
    StockModule,
    PriceListModule,
    SalesModule,
    DesignJobsModule,
    PrintOrdersModule,
    MachinesModule,
    ReportsModule,
  ],
  providers: [{ provide: APP_PIPE, useValue: validationPipe }],
})
export class AppModule {}
