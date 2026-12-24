import { Module } from '@nestjs/common';
import { CashSessionModule } from '../cash-session/cash-session.module.js';
import { PriceListModule } from '../price-list/price-list.module.js';
import { StockModule } from '../stock/stock.module.js';
import { SalesController } from './sales.controller.js';
import { SalesRepository } from './sales.repository.js';
import { SalesService } from './sales.service.js';

@Module({
  imports: [PriceListModule, StockModule, CashSessionModule],
  controllers: [SalesController],
  providers: [SalesService, SalesRepository],
  exports: [SalesService],
})
export class SalesModule {}
