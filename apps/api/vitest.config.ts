import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

if (existsSync('../../.env')) {
  process.loadEnvFile('../../.env');
}
if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set. See .env.example.');
}

// Tests never touch the development database.
const testDatabase = new URL(process.env.DATABASE_URL);
testDatabase.pathname += '_test';

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    env: {
      DATABASE_URL: testDatabase.href,
      // Tests replace ClerkGateway, so these are never sent to Clerk.
      CLERK_SECRET_KEY: 'sk_test_unused',
      WEB_ORIGIN: 'http://localhost:5173',
    },
    // The end-to-end tests share one database.
    fileParallelism: false,
    globalSetup: './test/create-test-database.ts',
  },
});
