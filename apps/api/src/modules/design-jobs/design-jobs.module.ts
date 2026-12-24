import { Module } from '@nestjs/common';
import { CashSessionModule } from '../cash-session/cash-session.module.js';
import { DesignJobsController } from './design-jobs.controller.js';
import { DesignJobsRepository } from './design-jobs.repository.js';
import { DesignJobsService } from './design-jobs.service.js';

@Module({
  imports: [CashSessionModule],
  controllers: [DesignJobsController],
  providers: [DesignJobsService, DesignJobsRepository],
  exports: [DesignJobsService],
})
export class DesignJobsModule {}
