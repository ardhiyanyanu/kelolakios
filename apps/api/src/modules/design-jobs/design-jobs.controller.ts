import {
  type CancelDesignJob,
  cancelDesignJobSchema,
  type CreateDesignJob,
  createDesignJobSchema,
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
import { TenantId } from '../../common/tenant-id.decorator.js';
import { DesignJobsService } from './design-jobs.service.js';

@Controller('design-jobs')
export class DesignJobsController {
  constructor(private readonly service: DesignJobsService) {}

  @Get()
  listUnfinished(@TenantId() tenantId: string) {
    return this.service.listUnfinished(tenantId);
  }

  @Get('finished')
  listFinished(
    @TenantId() tenantId: string,
    @Query('before', { schema: timeSchema.optional() }) before?: string,
  ) {
    return this.service.listFinished(tenantId, before);
  }

  @Get('settings')
  getSettings(@TenantId() tenantId: string) {
    return this.service.getSettings(tenantId);
  }

  @Put('settings')
  saveSettings(
    @TenantId() tenantId: string,
    @Body({ schema: designJobSettingsSchema }) body: DesignJobSettings,
  ) {
    return this.service.saveSettings(tenantId, body);
  }

  @Post()
  create(
    @TenantId() tenantId: string,
    @Body({ schema: createDesignJobSchema }) body: CreateDesignJob,
  ) {
    return this.service.create(tenantId, body);
  }

  @Put(':id')
  update(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveDesignJobSchema }) body: SaveDesignJob,
  ) {
    return this.service.update(tenantId, id, body);
  }

  @Put(':id/status')
  move(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: moveDesignJobSchema }) body: MoveDesignJob,
  ) {
    return this.service.move(tenantId, id, body);
  }

  @Post(':id/payments')
  pay(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: createJobPaymentSchema }) body: CreateJobPayment,
  ) {
    return this.service.pay(tenantId, id, body);
  }

  @Post(':id/payments/:paymentId/void')
  @HttpCode(200)
  voidPayment(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Param('paymentId', { schema: idSchema }) paymentId: string,
    @Body({ schema: voidSchema }) body: VoidInput,
  ) {
    return this.service.voidPayment(tenantId, id, paymentId, body);
  }

  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: cancelDesignJobSchema }) body: CancelDesignJob,
  ) {
    return this.service.cancel(tenantId, id, body);
  }
}
