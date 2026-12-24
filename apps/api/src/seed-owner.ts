import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { AuthService } from './modules/auth/auth.service.js';

const email = process.argv[2];
if (!email?.includes('@')) {
  console.error('Usage: pnpm seed:owner owner@example.com');
  process.exit(1);
}

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['error', 'warn'],
});
const result = await app.get(AuthService).seedOwner(email);
if (result.status === 'created') {
  console.log(`Created the Tenant and its Owner: ${email}`);
} else if (result.status === 'unchanged') {
  console.log(`The Owner is already ${email}. Nothing changed.`);
} else {
  console.log(
    `Changed the Owner from ${result.previousEmail} to ${email}. ` +
      'The old address no longer has access.',
  );
}
await app.close();
