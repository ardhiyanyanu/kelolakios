import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Client, escapeIdentifier } from 'pg';
import type { TestProject } from 'vitest/node';

/** Creates the test database when it is missing, then applies the migrations. */
export default async function setup(project: TestProject) {
  const url = new URL(project.config.env.DATABASE_URL!);
  const name = url.pathname.slice(1);

  const serverUrl = new URL(url);
  serverUrl.pathname = '/postgres';
  const server = new Client({
    connectionString: serverUrl.href,
    connectionTimeoutMillis: 5000,
  });
  try {
    await server.connect();
  } catch (cause) {
    throw new Error(
      `Tests need PostgreSQL at ${url.host}. Run: docker compose up -d --wait`,
      { cause },
    );
  }
  const existing = await server.query(
    'select 1 from pg_database where datname = $1',
    [name],
  );
  if (existing.rowCount === 0) {
    await server.query(`create database ${escapeIdentifier(name)}`);
  }
  await server.end();

  const db = drizzle(url.href);
  await migrate(db, { migrationsFolder: './src/db/migrations' });
  await db.$client.end();
}
