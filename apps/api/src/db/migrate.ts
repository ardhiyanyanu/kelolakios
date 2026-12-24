import { resolve } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

/** Applies new migrations. Deployment runs this before the new API starts. */
const db = drizzle(process.env.DATABASE_URL!);
await migrate(db, {
  migrationsFolder: resolve(import.meta.dirname, '../../src/db/migrations'),
});
await db.$client.end();
