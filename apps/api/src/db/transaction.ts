import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Database } from './database.js';

export type Transaction = Parameters<
  Parameters<Database['transaction']>[0]
>[0];

/**
 * Lets a service run several writes as one unit. The service passes the
 * transaction to its repository and to the other services it calls. When the
 * work throws, nothing is saved.
 */
@Injectable()
export class TransactionRunner {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  run<T>(work: (tx: Transaction) => Promise<T>): Promise<T> {
    return this.db.transaction(work);
  }
}
