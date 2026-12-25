import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { CashSessionModule } from '../cash-session/cash-session.module.js';
import { CustomerOrdersController } from './customer-orders.controller.js';
import { CustomerOrdersService } from './customer-orders.service.js';
import { FileStorageService } from './file-storage.service.js';
import { PrintOrdersController } from './print-orders.controller.js';
import { PrintOrdersRepository } from './print-orders.repository.js';
import { PrintOrdersService } from './print-orders.service.js';

@Module({
  imports: [AuthModule, CashSessionModule],
  controllers: [PrintOrdersController, CustomerOrdersController],
  providers: [
    PrintOrdersService,
    CustomerOrdersService,
    FileStorageService,
    PrintOrdersRepository,
  ],
})
export class PrintOrdersModule {}
