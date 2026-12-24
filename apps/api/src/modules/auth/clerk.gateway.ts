import { createClerkClient, verifyToken } from '@clerk/backend';
import { Injectable } from '@nestjs/common';

/** Everything the API asks of Clerk. Tests replace this class. */
@Injectable()
export class ClerkGateway {
  private readonly secretKey = required('CLERK_SECRET_KEY');
  private readonly webOrigin = required('WEB_ORIGIN');
  private readonly clerk = createClerkClient({ secretKey: this.secretKey });

  /** The Clerk user ID in a valid session token. Throws for any other token. */
  async verifySessionToken(token: string): Promise<string> {
    const claims = await verifyToken(token, {
      secretKey: this.secretKey,
      authorizedParties: [this.webOrigin],
    });
    return claims.sub;
  }

  async findVerifiedEmail(clerkUserId: string): Promise<string | undefined> {
    const user = await this.clerk.users.getUser(clerkUserId);
    const email = user.primaryEmailAddress;
    return email?.verification?.status === 'verified'
      ? email.emailAddress
      : undefined;
  }
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. See .env.example.`);
  }
  return value;
}
