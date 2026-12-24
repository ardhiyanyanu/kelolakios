import {
  type CloseCashSession,
  closeCashSessionSchema,
  type CreateCashEntry,
  createCashEntrySchema,
  idSchema,
  type OpenCashSession,
  openCashSessionSchema,
  timeSchema,
} from '@kelolakios/shared';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { CashSessionService } from './cash-session.service.js';

@Controller('cash-sessions')
export class CashSessionController {
  constructor(private readonly service: CashSessionService) {}

  @Get()
  listClosed(
    @TenantId() tenantId: string,
    @Query('before', { schema: timeSchema.optional() }) before?: string,
  ) {
    return this.service.listClosed(tenantId, before);
  }

  @Get('current')
  getCurrent(@TenantId() tenantId: string) {
    return this.service.getCurrent(tenantId);
  }

  @Post()
  open(
    @TenantId() tenantId: string,
    @Body({ schema: openCashSessionSchema }) body: OpenCashSession,
  ) {
    return this.service.open(tenantId, body);
  }

  @Post(':id/close')
  @HttpCode(200)
  close(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: closeCashSessionSchema }) body: CloseCashSession,
  ) {
    return this.service.close(tenantId, id, body.countedCash);
  }

  /** Always goes to the open session. */
  @Post('current/entries')
  @HttpCode(204)
  addEntry(
    @TenantId() tenantId: string,
    @Body({ schema: createCashEntrySchema }) body: CreateCashEntry,
  ) {
    return this.service.addManualEntry(tenantId, body);
  }
}
