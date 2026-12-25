import type { CreateUser, Role, TenantUser } from '@kelolakios/shared';
import { PasswordHasher } from '@nestjs/authentication';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type Transaction, TransactionRunner } from '../../db/transaction.js';
import { AuthRepository } from './auth.repository.js';

/** The users of a Tenant, as its Owner manages them. */
@Injectable()
export class UsersService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly passwords: PasswordHasher,
    private readonly transactions: TransactionRunner,
  ) {}

  list(tenantId: string): Promise<TenantUser[]> {
    return this.repository.listUsers(tenantId);
  }

  async create(
    tenantId: string,
    { password, ...user }: CreateUser,
  ): Promise<TenantUser> {
    await this.repository.insertUser({
      ...user,
      tenantId,
      passwordHash: await this.passwords.hash(password),
    });
    // Also finds the user when this request was sent before.
    const users = await this.list(tenantId);
    const saved = users.find(({ id }) => id === user.id);
    if (saved?.username !== user.username) {
      throw new ConflictException('Nama pengguna ini sudah pernah dipakai.');
    }
    return saved;
  }

  /** Ends the user's sessions, and never leaves the Tenant without an Owner. */
  async change(
    tenantId: string,
    id: string,
    changes: { role?: Role; active?: boolean },
  ): Promise<void> {
    await this.transactions.run(async (tx) => {
      // Before the user, as everywhere, so that two requests never wait for
      // each other.
      const owners = await this.repository.lockActiveOwners(tx, tenantId);
      const before = await this.lockUser(tx, tenantId, id);
      const after = { ...before, ...changes };
      if (after.role === before.role && after.active === before.active) {
        return;
      }
      const staysOwner = after.role === 'owner' && after.active;
      if (!staysOwner && owners.every((owner) => owner.id === id)) {
        throw new ConflictException(
          'Ini satu-satunya Owner yang aktif. Tambahkan Owner lain dulu.',
        );
      }
      await this.repository.updateUser(tx, tenantId, id, changes);
      await this.repository.deleteSessions(tx, id);
    });
  }

  /** `password` is temporary: the user must change it at the next sign-in. */
  async resetPassword(
    tenantId: string,
    id: string,
    password: string,
  ): Promise<void> {
    const passwordHash = await this.passwords.hash(password);
    await this.transactions.run(async (tx) => {
      await this.lockUser(tx, tenantId, id);
      await this.repository.setPassword(
        tenantId,
        id,
        { passwordHash, mustChangePassword: true },
        tx,
      );
      await this.repository.deleteSessions(tx, id);
    });
  }

  private async lockUser(tx: Transaction, tenantId: string, id: string) {
    const user = await this.repository.lockUser(tx, tenantId, id);
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan.');
    }
    return user;
  }
}
