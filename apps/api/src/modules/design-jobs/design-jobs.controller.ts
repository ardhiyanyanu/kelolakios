import {
  type CancelDesignJob,
  cancelDesignJobSchema,
  type CreateDesignJob,
  createDesignJobSchema,
  type CreateJobClicks,
  createJobClicksSchema,
  type CreateJobPayment,
  createJobPaymentSchema,
  type DesignJobSettings,
  designJobSettingsSchema,
  idSchema,
  type MoveDesignJob,
  moveDesignJobSchema,
  type SaveDesignJob,
  saveDesignJobSchema,
  timeSchema,
  type VoidInput,
  voidSchema,
} from '@kelolakios/shared';
import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { DesignJobsService } from './design-jobs.service.js';

@Controller('design-jobs')
export class DesignJobsController {
  constructor(private readonly service: DesignJobsService) {}

  @Access('design-jobs', 'read')
  @Get()
  listUnfinished(@TenantId() tenantId: string) {
    return this.service.listUnfinished(tenantId);
  }

  @Access('design-jobs', 'read')
  @Get('finished')
  listFinished(
    @TenantId() tenantId: string,
    @Query('before', { schema: timeSchema.optional() }) before?: string,
  ) {
    return this.service.listFinished(tenantId, before);
  }

  @Access('shop', 'read')
  @Get('settings')
  getSettings(@TenantId() tenantId: string) {
    return this.service.getSettings(tenantId);
  }

  @Access('shop', 'write')
  @Put('settings')
  saveSettings(
    @TenantId() tenantId: string,
    @Body({ schema: designJobSettingsSchema }) body: DesignJobSettings,
  ) {
    return this.service.saveSettings(tenantId, body);
  }

  @Access('design-jobs', 'write')
  @Post()
  create(
    @TenantId() tenantId: string,
    @Body({ schema: createDesignJobSchema }) body: CreateDesignJob,
  ) {
    return this.service.create(tenantId, body);
  }

  @Access('design-jobs', 'write')
  @Put(':id')
  update(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveDesignJobSchema }) body: SaveDesignJob,
  ) {
    return this.service.update(tenantId, id, body);
  }

  @Access('design-jobs', 'write')
  @Put(':id/status')
  move(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: moveDesignJobSchema }) body: MoveDesignJob,
  ) {
    return this.service.move(tenantId, id, body);
  }

  @Access('design-jobs', 'write')
  @Post(':id/payments')
  pay(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: createJobPaymentSchema }) body: CreateJobPayment,
  ) {
    return this.service.pay(tenantId, id, body, user.username);
  }

  @Access('design-jobs', 'write')
  @Post(':id/payments/:paymentId/void')
  @HttpCode(200)
  voidPayment(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Param('paymentId', { schema: idSchema }) paymentId: string,
    @Body({ schema: voidSchema }) body: VoidInput,
  ) {
    return this.service.voidPayment(tenantId, id, paymentId, body, user.username);
  }

  @Access('design-jobs', 'write')
  @Post(':id/clicks')
  addClicks(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: createJobClicksSchema }) body: CreateJobClicks,
  ) {
    return this.service.addClicks(tenantId, id, body, user.username);
  }

  @Access('design-jobs', 'write')
  @Post(':id/clicks/:clicksId/void')
  @HttpCode(200)
  voidClicks(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Param('clicksId', { schema: idSchema }) clicksId: string,
    @Body({ schema: voidSchema }) body: VoidInput,
  ) {
    return this.service.voidClicks(tenantId, id, clicksId, body, user.username);
  }

  @Access('design-jobs', 'write')
  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: cancelDesignJobSchema }) body: CancelDesignJob,
  ) {
    return this.service.cancel(tenantId, id, body, user.username);
  }
}
