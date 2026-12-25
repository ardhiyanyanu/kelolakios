import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { TenantsService } from './modules/auth/tenants.service.js';

/** Runs work outside HTTP, and prints what went wrong without a stack. */
export async function runScript(
  work: (tenants: TenantsService) => Promise<void>,
): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  try {
    await work(app.get(TenantsService));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  } finally {
    await app.close();
  }
}
