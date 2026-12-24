import { Module } from '@nestjs/common';
import { StockModule } from '../stock/stock.module.js';
import { PriceListController } from './price-list.controller.js';
import { PriceListRepository } from './price-list.repository.js';
import { PriceListService } from './price-list.service.js';

@Module({
  imports: [StockModule],
  controllers: [PriceListController],
  providers: [PriceListService, PriceListRepository],
  exports: [PriceListService],
})
export class PriceListModule {}
