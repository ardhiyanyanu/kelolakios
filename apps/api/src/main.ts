import { APP_NAME } from '@kelolakios/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

const app = await NestFactory.create(AppModule);
// Closes the database connections when the process is asked to stop.
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3000);
Logger.log(`${APP_NAME} API: ${await app.getUrl()}`, 'Main');
