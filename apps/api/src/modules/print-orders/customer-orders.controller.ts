import type { IncomingMessage } from 'node:http';
import {
  type CreatePrintOrder,
  createPrintOrderSchema,
  idSchema,
} from '@kelolakios/shared';
import { Public } from '@nestjs/authentication';
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  Post,
  Put,
  Req,
} from '@nestjs/common';
import { CustomerOrdersService } from './customer-orders.service.js';

/** For customers, who do not sign in. */
@Public()
@Controller('customer-orders')
export class CustomerOrdersController {
  constructor(private readonly service: CustomerOrdersService) {}

  @Get('shop')
  info(@Headers('host') host?: string) {
    return this.service.getInfo(host);
  }

  @Post()
  create(
    @Headers('host') host: string | undefined,
    @Body({ schema: createPrintOrderSchema }) body: CreatePrintOrder,
  ) {
    return this.service.create(host, body);
  }

  @Get(':id')
  get(
    @Headers('host') host: string | undefined,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.service.get(host, id);
  }

  /** The body is the file itself, which goes to the bucket as it arrives. */
  @Put(':id/files/:fileId')
  @HttpCode(204)
  async upload(
    @Headers('host') host: string | undefined,
    @Param('id', { schema: idSchema }) id: string,
    @Param('fileId', { schema: idSchema }) fileId: string,
    @Req() request: IncomingMessage,
  ) {
    try {
      const length = Number(request.headers['content-length']);
      await this.service.upload(host, id, fileId, request, length);
    } finally {
      // The browser reads the answer only after it has sent everything.
      request.resume();
    }
  }

  @Post(':id/send')
  @HttpCode(200)
  send(
    @Headers('host') host: string | undefined,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.service.send(host, id);
  }

  @Post(':id/cancel')
  @HttpCode(204)
  cancel(
    @Headers('host') host: string | undefined,
    @Param('id', { schema: idSchema }) id: string,
  ) {
    return this.service.cancel(host, id);
  }
}
