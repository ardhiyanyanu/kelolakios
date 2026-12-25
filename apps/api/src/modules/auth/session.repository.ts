import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, lt, lte } from 'drizzle-orm';
import type { Database } from '../../db/database.js';
import { sessions } from './auth.schema.js';

/**
 * Where @nestjs/authentication keeps the sessions. A session belongs to a
 * user, and so to a Tenant; the sign-in guard checks it against the address.
 */
@Injectable()
export class SessionRepository implements SessionStore {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const [session] = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.id, id));
    return session;
  }

  /** Also clears away the sessions that have ended. */
  async createSession(record: SessionRecord): Promise<void> {
    const { id, userId, createdAt, lastActiveAt, expiresAt } = record;
    await this.db.delete(sessions).where(lte(sessions.expiresAt, createdAt));
    await this.db
      .insert(sessions)
      .values({ id, userId, createdAt, lastActiveAt, expiresAt });
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.db
      .update(sessions)
      .set({ lastActiveAt })
      .where(and(eq(sessions.id, id), lt(sessions.lastActiveAt, lastActiveAt)));
  }

  async deleteSession(id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(sessions)
      .where(eq(sessions.id, id))
      .returning({ id: sessions.id });
    return deleted.length > 0;
  }

  listUserSessions(userId: string): Promise<SessionRecord[]> {
    return this.db.select().from(sessions).where(eq(sessions.userId, userId));
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.userId, userId));
  }
}
