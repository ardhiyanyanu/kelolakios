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
import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { CashSessionService } from './cash-session.service.js';

@Controller('cash-sessions')
export class CashSessionController {
  constructor(private readonly service: CashSessionService) {}

  @Access('cash-session', 'read')
  @Get()
  listClosed(
    @TenantId() tenantId: string,
    @Query('before', { schema: timeSchema.optional() }) before?: string,
  ) {
    return this.service.listClosed(tenantId, before);
  }

  @Access('cash-session', 'read')
  @Get('current')
  getCurrent(@TenantId() tenantId: string) {
    return this.service.getCurrent(tenantId);
  }

  @Access('cash-session', 'write')
  @Post()
  open(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Body({ schema: openCashSessionSchema }) body: OpenCashSession,
  ) {
    return this.service.open(tenantId, body, user.username);
  }

  @Access('cash-session', 'write')
  @Post(':id/close')
  @HttpCode(200)
  close(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: closeCashSessionSchema }) body: CloseCashSession,
  ) {
    return this.service.close(tenantId, id, body.countedCash, user.username);
  }

  /** Always goes to the open session. */
  @Access('cash-session', 'write')
  @Post('current/entries')
  @HttpCode(204)
  addEntry(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Body({ schema: createCashEntrySchema }) body: CreateCashEntry,
  ) {
    return this.service.addManualEntry(tenantId, body, user.username);
  }
}
