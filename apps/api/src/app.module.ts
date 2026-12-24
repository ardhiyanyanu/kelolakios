import { Module } from '@nestjs/common';
import { APP_PIPE } from '@nestjs/core';
import { validationPipe } from './common/validation.pipe.js';
import { DatabaseModule } from './db/database.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CashSessionModule } from './modules/cash-session/cash-session.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { PriceListModule } from './modules/price-list/price-list.module.js';
import { SalesModule } from './modules/sales/sales.module.js';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    HealthModule,
    PriceListModule,
    CashSessionModule,
    SalesModule,
  ],
  providers: [{ provide: APP_PIPE, useValue: validationPipe }],
})
export class AppModule {}
