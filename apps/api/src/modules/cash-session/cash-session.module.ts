import { Module } from '@nestjs/common';
import { CashSessionController } from './cash-session.controller.js';
import { CashSessionRepository } from './cash-session.repository.js';
import { CashSessionService } from './cash-session.service.js';

@Module({
  controllers: [CashSessionController],
  providers: [CashSessionService, CashSessionRepository],
  exports: [CashSessionService],
})
export class CashSessionModule {}
