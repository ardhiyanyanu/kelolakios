import { Global, Logger, Module } from '@nestjs/common';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { TransactionRunner } from './transaction.js';

function connect() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. See .env.example.');
  }

  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
  // Without this listener, losing the database stops the whole API. The pool
  // drops the broken connection and opens a new one for the next query.
  pool.on('error', (error) => {
    Logger.error(`Lost a database connection: ${error.message}`, 'Database');
  });
  return { db: drizzle({ client: pool }) };
}

@Global()
@Module({
  imports: [DrizzleModule.forRootAsync({ useFactory: connect })],
  providers: [TransactionRunner],
  exports: [TransactionRunner],
})
export class DatabaseModule {}
