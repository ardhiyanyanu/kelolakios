import { APP_NAME } from '@kelolakios/shared';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';

const app = await NestFactory.create(AppModule);
// Only the web app may call the API from a browser.
app.enableCors({ origin: process.env.WEB_ORIGIN });
// Closes the database connections when the process is asked to stop.
app.enableShutdownHooks();
await app.listen(process.env.PORT ?? 3000);
Logger.log(`${APP_NAME} API: ${await app.getUrl()}`, 'Main');
