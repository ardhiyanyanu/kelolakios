import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq } from 'drizzle-orm';
import type { SignedInUser } from '../../common/signed-in-user.js';
import type { Database } from '../../db/database.js';
import type { Transaction } from '../../db/transaction.js';
import { type ShopDetails, tenants, users } from './auth.schema.js';

const signedInUser = {
  id: users.id,
  tenantId: users.tenantId,
  email: users.email,
};

const shopDetails = {
  name: tenants.name,
  address: tenants.address,
  phone: tenants.phone,
};

/**
 * The lookups used to sign in have no Tenant filter: they are what finds the
 * Tenant. Every other query filters by Tenant ID.
 */
@Injectable()
export class AuthRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findByClerkUserId(
    clerkUserId: string,
  ): Promise<SignedInUser | undefined> {
    const [user] = await this.db
      .select(signedInUser)
      .from(users)
      .where(eq(users.clerkUserId, clerkUserId));
    return user;
  }

  /** Links the user with this email to the Clerk account, if there is one. */
  async linkByEmail(
    email: string,
    clerkUserId: string,
  ): Promise<SignedInUser | undefined> {
    const [user] = await this.db
      .update(users)
      .set({ clerkUserId })
      .where(eq(users.email, email))
      .returning(signedInUser);
    return user;
  }

  async findMe(tenantId: string, userId: string) {
    const [me] = await this.db
      .select({ email: users.email, tenantName: tenants.name })
      .from(users)
      .innerJoin(tenants, eq(tenants.id, users.tenantId))
      .where(and(eq(users.tenantId, tenantId), eq(users.id, userId)));
    return me;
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

  listUsers(tenantId: string) {
    return this.db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.tenantId, tenantId))
      .orderBy(asc(users.email));
  }

  /** For the seed command only: version 1 has one Tenant with one user. */
  async findFirstUser(tx: Transaction): Promise<SignedInUser | undefined> {
    const [user] = await tx
      .select(signedInUser)
      .from(users)
      .orderBy(asc(users.createdAt))
      .limit(1);
    return user;
  }

  async insertTenant(tx: Transaction, tenant: { id: string; name: string }) {
    await tx.insert(tenants).values(tenant);
  }

  async insertUser(tx: Transaction, user: SignedInUser) {
    await tx.insert(users).values(user);
  }

  async changeEmail(tx: Transaction, user: SignedInUser, email: string) {
    await tx
      .update(users)
      .set({ email, clerkUserId: null })
      .where(and(eq(users.tenantId, user.tenantId), eq(users.id, user.id)));
  }
}
