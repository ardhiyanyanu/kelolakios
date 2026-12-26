import {
  idSchema,
  type MovePrintOrder,
  movePrintOrderSchema,
} from '@kelolakios/shared';
import { CurrentUser } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  Post,
  Put,
  StreamableFile,
} from '@nestjs/common';
import { Access } from '../../common/access.js';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TenantId } from '../../common/tenant-id.decorator.js';
import { PrintOrdersService } from './print-orders.service.js';

@Controller('print-orders')
export class PrintOrdersController {
  constructor(private readonly service: PrintOrdersService) {}

  @Access('print-orders', 'read')
  @Get()
  list(@TenantId() tenantId: string) {
    return this.service.list(tenantId);
  }

  @Access('print-orders', 'read')
  @Get(':id')
  get(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.service.get(tenantId, id);
  }

  /** Always saved, never opened in the browser: a stranger made the file. */
  @Access('print-orders', 'read')
  @Get(':id/files/:fileId')
  @Header('X-Content-Type-Options', 'nosniff')
  async file(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Param('fileId', { schema: idSchema }) fileId: string,
  ) {
    const file = await this.service.openFile(tenantId, id, fileId);
    return new StreamableFile(file.content, {
      type: 'application/octet-stream',
      length: file.size,
      disposition: `attachment; filename*=UTF-8''${encodeFileName(file.name)}`,
    });
  }

  @Access('print-orders', 'write')
  @Put(':id/status')
  @HttpCode(204)
  move(
    @TenantId() tenantId: string,
    @CurrentUser() user: SignedInUser,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: movePrintOrderSchema }) body: MovePrintOrder,
  ) {
    return this.service.move(tenantId, id, body.status, user.username);
  }

  @Access('print-orders', 'write')
  @Post(':id/delete')
  @HttpCode(204)
  delete(
    @TenantId() tenantId: string,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.service.delete(tenantId, id);
  }
}

/** These four are allowed in an address, but not in this header. */
const encodeFileName = (name: string) =>
  encodeURIComponent(name.toWellFormed()).replaceAll(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
