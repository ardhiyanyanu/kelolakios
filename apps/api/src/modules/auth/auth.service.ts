import type {
  Me,
  ShopDetails,
  SignIn,
  SignInInfo,
} from '@kelolakios/shared';
import {
  PasswordHasher,
  SessionService,
  SignInService,
} from '@nestjs/authentication';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { SignedInUser } from '../../common/signed-in-user.js';
import { AuthRepository } from './auth.repository.js';

const MAX_WRONG_PASSWORDS = 5;
const LOCK_MS = 15 * 60_000;

@Injectable()
export class AuthService {
  constructor(
    private readonly repository: AuthRepository,
    private readonly passwords: PasswordHasher,
    private readonly sessions: SessionService,
    private readonly signIns: SignInService,
  ) {}

  /** `host` is the Host header: the address in the browser. */
  async findTenant(host: string | undefined) {
    const name = host?.toLowerCase().replace(/:\d+$/, '');
    return name ? this.repository.findTenantByHost(name) : undefined;
  }

  findSignedInUser(userId: string) {
    return this.repository.findSignedInUser(userId);
  }

  async getSignInInfo(host: string | undefined): Promise<SignInInfo> {
    return { tenantName: (await this.requireTenant(host)).name };
  }

  /** Also sets the session cookie on the response. */
  async signIn(
    host: string | undefined,
    { username, password }: SignIn,
  ): Promise<Me> {
    const tenant = await this.requireTenant(host);
    const user = await this.repository.findCredentials(tenant.id, username);
    const mayTry =
      user !== undefined &&
      (await this.repository.countAttempt(
        tenant.id,
        user.id,
        MAX_WRONG_PASSWORDS,
        LOCK_MS,
      ));
    // Takes as long, and says the same, for an unknown or locked username.
    const isRight = await this.passwords.verify(
      password,
      mayTry ? (user.passwordHash ?? undefined) : undefined,
    );
    if (!user || !isRight) {
      throw new UnauthorizedException(
        'Nama pengguna atau kata sandi salah. Setelah 5 kali salah, nama pengguna dikunci 15 menit.',
      );
    }
    await this.repository.clearAttempts(tenant.id, user.id);
    await this.signIns.signIn(user.id, { method: 'password' });
    return toMe(user, tenant.name);
  }

  async signOut(): Promise<void> {
    await this.signIns.signOut();
  }

  async getMe(user: SignedInUser): Promise<Me> {
    const { name } = await this.getShopDetails(user.tenantId);
    return toMe(user, name);
  }

  /** Replaces a temporary password, and ends the user's other sessions. */
  async changePassword(
    user: SignedInUser,
    sessionId: string,
    password: string,
  ): Promise<void> {
    if (!user.mustChangePassword) {
      throw new ConflictException('Kata sandi ini sudah diganti.');
    }
    const current = await this.repository.findPasswordHash(
      user.tenantId,
      user.id,
    );
    if (await this.passwords.verify(password, current ?? undefined)) {
      throw new BadRequestException(
        'Kata sandi baru harus berbeda dari kata sandi sementara.',
      );
    }
    await this.repository.setPassword(user.tenantId, user.id, {
      passwordHash: await this.passwords.hash(password),
      mustChangePassword: false,
    });
    await this.sessions.revokeAll(user.id, { except: sessionId });
    await this.signIns.rotateSession();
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

  /** The same as `findTenant`, but refuses an address of no Tenant. */
  async requireTenant(host: string | undefined) {
    const tenant = await this.findTenant(host);
    if (!tenant) {
      throw new NotFoundException(
        'Tidak ada toko di alamat ini. Periksa lagi alamatnya.',
      );
    }
    return tenant;
  }
}

function toMe(
  { id, username, role, mustChangePassword }: SignedInUser,
  tenantName: string,
): Me {
  return { id, username, role, mustChangePassword, tenantName };
}
