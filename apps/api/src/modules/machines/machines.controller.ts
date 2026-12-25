import {
  type ConfirmWaste,
  confirmWasteSchema,
  type CreateMachine,
  createMachineSchema,
  type CreateReading,
  createReadingSchema,
  idSchema,
  type SaveMachine,
  saveMachineSchema,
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
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { MachinesService } from './machines.service.js';

@Controller('machines')
export class MachinesController {
  constructor(private readonly service: MachinesService) {}

  @Access('machines', 'read')
  @Get()
  list(@TenantId() tenantId: string) {
    return this.service.list(tenantId);
  }

  @Access('machines', 'write')
  @Post()
  create(
    @TenantId() tenantId: string,
    @Body({ schema: createMachineSchema }) body: CreateMachine,
  ) {
    return this.service.create(tenantId, body);
  }

  @Access('machines', 'write')
  @Put(':id')
  update(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: saveMachineSchema }) body: SaveMachine,
  ) {
    return this.service.update(tenantId, id, body);
  }

  @Access('meter-readings', 'read')
  @Get(':id/readings')
  listReadings(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.service.listReadings(tenantId, id);
  }

  @Access('meter-readings', 'write')
  @Post(':id/readings')
  read(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: createReadingSchema }) body: CreateReading,
  ) {
    return this.service.read(tenantId, id, body, user.username);
  }

  @Access('meter-readings', 'write')
  @Post(':id/readings/:readingId/void')
  @HttpCode(200)
  voidReading(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Param('readingId', { schema: idSchema }) readingId: string,
    @Body({ schema: voidSchema }) body: VoidInput,
  ) {
    return this.service.voidReading(
      tenantId,
      id,
      readingId,
      body,
      user.username,
    );
  }

  @Access('machines', 'write')
  @Post(':id/readings/:readingId/waste')
  @HttpCode(200)
  confirmWaste(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Param('readingId', { schema: idSchema }) readingId: string,
    @Body({ schema: confirmWasteSchema }) body: ConfirmWaste,
  ) {
    return this.service.confirmWaste(
      tenantId,
      id,
      readingId,
      body,
      user.username,
    );
  }
}
