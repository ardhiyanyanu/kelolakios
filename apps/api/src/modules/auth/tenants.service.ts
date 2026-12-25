import { randomInt, randomUUID } from 'node:crypto';
import { nameSchema, usernameSchema } from '@kelolakios/shared';
import { PasswordHasher } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { TransactionRunner } from '../../db/transaction.js';
import { AuthRepository } from './auth.repository.js';

export interface NewTenant {
  shortName: string;
  shopName: string;
  ownerUsername: string;
  /** The full address, such as toko.kelolakios.ardhiyan.dev. */
  host: string;
}

/** What only a script may do. Its messages are for whoever runs the script. */
@Injectable()
export class TenantsService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly passwords: PasswordHasher,
    private readonly transactions: TransactionRunner,
  ) {}

  /** Returns the temporary password of the Owner. */
  async create(input: NewTenant): Promise<string> {
    if (!/^[a-z0-9]([a-z0-9-]{0,40}[a-z0-9])?$/.test(input.shortName)) {
      throw new Error(
        'The short name may have only lower-case letters, digits and hyphens.',
      );
    }
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(input.host)) {
      throw new Error(
        'Write the address in lower case, without https:// and without a port.',
      );
    }
    const name = nameSchema.parse(input.shopName);
    const username = usernameSchema.parse(input.ownerUsername);
    const password = temporaryPassword();
    const passwordHash = await this.passwords.hash(password);

    await this.transactions.run(async (tx) => {
      const tenantId = randomUUID();
      const { shortName, host } = input;
      if (
        !(await this.repository.insertTenant(tx, {
          id: tenantId,
          shortName,
          name,
        }))
      ) {
        throw new Error(`There is already a Tenant named ${shortName}.`);
      }
      if (!(await this.repository.insertHost(tx, tenantId, host))) {
        throw new Error(`${host} already belongs to a Tenant.`);
      }
      await this.repository.insertUser(
        { id: randomUUID(), tenantId, username, role: 'owner', passwordHash },
        tx,
      );
    });
    return password;
  }

  /** The username is needed only when the Tenant has more than one Owner. */
  async resetOwnerPassword(
    shortName: string,
    username?: string,
  ): Promise<{ username: string; password: string }> {
    const password = temporaryPassword();
    const passwordHash = await this.passwords.hash(password);
    return this.transactions.run(async (tx) => {
      const tenant = await this.repository.findTenantByShortName(tx, shortName);
      if (!tenant) {
        throw new Error(`There is no Tenant named ${shortName}.`);
      }
      const owners = await this.repository.lockActiveOwners(tx, tenant.id);
      const matches = owners.filter(
        (owner) => username === undefined || owner.username === username,
      );
      const [owner] = matches;
      if (!owner || matches.length > 1) {
        const names = owners.map((o) => o.username).join(', ');
        throw new Error(`Name one of the active Owners: ${names}.`);
      }
      await this.repository.setPassword(
        tenant.id,
        owner.id,
        { passwordHash, mustChangePassword: true },
        tx,
      );
      await this.repository.deleteSessions(tx, owner.id);
      return { username: owner.username, password };
    });
  }
}

/** Without characters that look alike, because it is copied by hand. */
function temporaryPassword(): string {
  const characters = 'abcdefghjkmnpqrstuvwxyz23456789';
  return Array.from(
    { length: 12 },
    () => characters[randomInt(characters.length)],
  ).join('');
}
