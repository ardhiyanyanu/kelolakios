import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, isNull, lte, or, sql } from 'drizzle-orm';
import type { SignedInUser } from '../../common/signed-in-user.js';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import {
  sessions,
  type ShopDetails,
  tenantHosts,
  tenants,
  users,
} from './auth.schema.js';

type User = typeof users.$inferSelect;
type NewUser = Pick<
  User,
  'id' | 'tenantId' | 'username' | 'role' | 'passwordHash'
>;

const signedInUser = {
  id: users.id,
  tenantId: users.tenantId,
  username: users.username,
  role: users.role,
  mustChangePassword: users.mustChangePassword,
};

const shopDetails = {
  name: tenants.name,
  address: tenants.address,
  phone: tenants.phone,
};

/**
 * Finding the Tenant of an address and the user of a session has no Tenant
 * filter: these are what finds the Tenant. Every other query filters by it.
 */
@Injectable()
export class AuthRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findTenantByHost(host: string) {
    const [tenant] = await this.db
      .select({ id: tenants.id, name: tenants.name })
      .from(tenantHosts)
      .innerJoin(tenants, eq(tenants.id, tenantHosts.tenantId))
      .where(eq(tenantHosts.host, host));
    return tenant;
  }

  /** Only while the user is active. */
  async findSignedInUser(userId: string): Promise<SignedInUser | undefined> {
    const [user] = await this.db
      .select(signedInUser)
      .from(users)
      .where(and(eq(users.id, userId), eq(users.active, true)));
    return user;
  }

  /** Only while the user is active. */
  async findCredentials(tenantId: string, username: string) {
    const [user] = await this.db
      .select({ ...signedInUser, passwordHash: users.passwordHash })
      .from(users)
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.username, username),
          eq(users.active, true),
        ),
      );
    return user;
  }

  /**
   * Counts a sign-in as wrong before the password is checked, so that many
   * guesses at once cannot pass the limit. `false`: the username is locked.
   */
  async countAttempt(
    tenantId: string,
    userId: string,
    limit: number,
    lockMs: number,
  ) {
    const now = new Date();
    const lockedUntil = new Date(now.getTime() + lockMs);
    // A lock that has ended starts the count again.
    const count = sql`case when ${users.lockedUntil} is null
      then ${users.failedSignIns} + 1 else 1 end`;
    const counted = await this.db
      .update(users)
      .set({
        failedSignIns: count,
        lockedUntil: sql`case when ${count} >= ${limit}
          then ${lockedUntil.toISOString()}::timestamptz end`,
      })
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.id, userId),
          or(isNull(users.lockedUntil), lte(users.lockedUntil, now)),
        ),
      )
      .returning({ id: users.id });
    return counted.length > 0;
  }

  async clearAttempts(tenantId: string, userId: string) {
    await this.db
      .update(users)
      .set({ failedSignIns: 0, lockedUntil: null })
      .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
  }

  async findPasswordHash(tenantId: string, userId: string) {
    const [user] = await this.db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
    return user?.passwordHash;
  }

  /** Also ends the lock. */
  async setPassword(
    tenantId: string,
    userId: string,
    password: { passwordHash: string; mustChangePassword: boolean },
    tx: Database | Transaction = this.db,
  ) {
    await tx
      .update(users)
      .set({ ...password, failedSignIns: 0, lockedUntil: null })
      .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
  }

  async findShopDetails(tenantId: string): Promise<ShopDetails | undefined> {
    const [details] = await this.db
      .select(shopDetails)
      .from(tenants)
      .where(eq(tenants.id, tenantId));
    return details;
  }

  async saveShopDetails(tenantId: string, details: ShopDetails) {
    await this.db.update(tenants).set(details).where(eq(tenants.id, tenantId));
  }

  /** Active users first. */
  listUsers(tenantId: string) {
    return this.db
      .select({
        id: users.id,
        username: users.username,
        role: users.role,
        active: users.active,
      })
      .from(users)
      .where(eq(users.tenantId, tenantId))
      .orderBy(sql`${users.active} desc`, asc(users.username));
  }

  /** Does nothing when the ID or the username is taken. */
  async insertUser(user: NewUser, tx: Database | Transaction = this.db) {
    await tx
      .insert(users)
      .values({ ...user, mustChangePassword: true })
      .onConflictDoNothing();
  }

  /** Lets no one else change this user until the transaction ends. */
  async lockUser(tx: Transaction, tenantId: string, id: string) {
    const [user] = await tx
      .select({ role: users.role, active: users.active })
      .from(users)
      .where(and(eq(users.tenantId, tenantId), eq(users.id, id)))
      .for('no key update');
    return user;
  }

  /** The same for every active Owner. Always in the same order. */
  lockActiveOwners(tx: Transaction, tenantId: string) {
    return tx
      .select({ id: users.id, username: users.username })
      .from(users)
      .where(
        and(
          eq(users.tenantId, tenantId),
          eq(users.role, 'owner'),
          eq(users.active, true),
        ),
      )
      .orderBy(asc(users.id))
      .for('no key update');
  }

  async updateUser(
    tx: Transaction,
    tenantId: string,
    id: string,
    changes: Partial<Pick<User, 'role' | 'active'>>,
  ) {
    await tx
      .update(users)
      .set(changes)
      .where(and(eq(users.tenantId, tenantId), eq(users.id, id)));
  }

  /** The caller has checked that the user belongs to the Tenant. */
  async deleteSessions(tx: Transaction, userId: string) {
    await tx.delete(sessions).where(eq(sessions.userId, userId));
  }

  // For the scripts, which work outside any Tenant.

  async findTenantByShortName(tx: Transaction, shortName: string) {
    const [tenant] = await tx
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.shortName, shortName));
    return tenant;
  }

  /** `false`: the short name is taken. */
  async insertTenant(
    tx: Transaction,
    tenant: { id: string; shortName: string; name: string },
  ) {
    const inserted = await tx
      .insert(tenants)
      .values(tenant)
      .onConflictDoNothing()
      .returning({ id: tenants.id });
    return inserted.length > 0;
  }

  /** `false`: the address is taken. */
  async insertHost(tx: Transaction, tenantId: string, host: string) {
    const inserted = await tx
      .insert(tenantHosts)
      .values({ tenantId, host })
      .onConflictDoNothing()
      .returning({ host: tenantHosts.host });
    return inserted.length > 0;
  }
}
