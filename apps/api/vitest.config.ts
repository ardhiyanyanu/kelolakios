import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

if (existsSync('../../.env')) {
  process.loadEnvFile('../../.env');
}
for (const name of ['DATABASE_URL', 'BUCKET_NAME']) {
  if (!process.env[name]) {
    throw new Error(`${name} is not set. See .env.example.`);
  }
}

// Tests never touch the development database and files.
const testDatabase = new URL(process.env.DATABASE_URL!);
testDatabase.pathname += '_test';
const testBucket = `${process.env.BUCKET_NAME}-test`;

export default defineConfig({
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    env: { DATABASE_URL: testDatabase.href, BUCKET_NAME: testBucket },
    // The end-to-end tests share one database.
    fileParallelism: false,
    globalSetup: './test/create-test-database.ts',
  },
});
