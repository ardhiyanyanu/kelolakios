import { randomUUID } from 'node:crypto';
import {
  APP_NAME,
  type Me,
  type ShopDetails,
  type TenantUser,
} from '@kelolakios/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { TransactionRunner } from '../../db/transaction.js';
import { AuthRepository } from './auth.repository.js';

export type SeedResult =
  | { status: 'created' }
  | { status: 'unchanged' }
  | { status: 'email-changed'; previousEmail: string };

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly transactions: TransactionRunner,
  ) {}

  findByClerkUserId(clerkUserId: string): Promise<SignedInUser | undefined> {
    return this.repository.findByClerkUserId(clerkUserId);
  }

  /** `verifiedEmail` must be an address that Clerk has verified. */
  linkByEmail(
    verifiedEmail: string,
    clerkUserId: string,
  ): Promise<SignedInUser | undefined> {
    return this.repository.linkByEmail(normalize(verifiedEmail), clerkUserId);
  }

  async getMe(tenantId: string, userId: string): Promise<Me> {
    const me = await this.repository.findMe(tenantId, userId);
    if (!me) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }
    return me;
  }

  async getShopDetails(tenantId: string): Promise<ShopDetails> {
    const details = await this.repository.findShopDetails(tenantId);
    if (!details) {
      throw new NotFoundException('Data toko tidak ditemukan.');
    }
    return details;
  }

  async saveShopDetails(
    tenantId: string,
    details: ShopDetails,
  ): Promise<ShopDetails> {
    await this.repository.saveShopDetails(tenantId, details);
    return details;
  }

  listUsers(tenantId: string): Promise<TenantUser[]> {
    return this.repository.listUsers(tenantId);
  }

  /**
   * Creates the Tenant and its Owner. Running it again with another email
   * changes the Owner's email, so that the old address loses access.
   */
  seedOwner(rawEmail: string): Promise<SeedResult> {
    const email = normalize(rawEmail);
    return this.transactions.run(async (tx) => {
      const owner = await this.repository.findFirstUser(tx);
      if (!owner) {
        const tenantId = randomUUID();
        await this.repository.insertTenant(tx, {
          id: tenantId,
          name: APP_NAME,
        });
        await this.repository.insertUser(tx, {
          id: randomUUID(),
          tenantId,
          email,
        });
        return { status: 'created' };
      }
      if (owner.email === email) {
        return { status: 'unchanged' };
      }
      await this.repository.changeEmail(tx, owner, email);
      return { status: 'email-changed', previousEmail: owner.email };
    });
  }
}

function normalize(email: string): string {
  return email.trim().toLowerCase();
}
