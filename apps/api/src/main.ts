import { APP_NAME } from '@kelolakios/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { PrintOrdersService } from './modules/print-orders/print-orders.service.js';

/** For the largest file over a slow phone connection. Node allows 5 minutes. */
const UPLOAD_TIME_LIMIT_MS = 20 * 60_000;

const app = await NestFactory.create(AppModule);
// Closes the database connections when the process is asked to stop.
app.enableShutdownHooks();
app.getHttpServer().requestTimeout = UPLOAD_TIME_LIMIT_MS;
app.get(PrintOrdersService).startDeletingOld();
await app.listen(process.env.PORT ?? 3000);
Logger.log(`${APP_NAME} API: ${await app.getUrl()}`, 'Main');
