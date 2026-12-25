# Own username and password sign-in, with one address for each Tenant

Replaces [ADR 0002](0002-clerk-google-sign-in.md).

The app handles sign-in itself, with the first-party NestJS packages `@nestjs/authentication` and `@nestjs/authorization`. Users sign in with a username and password. Shop staff share devices and may have no Google account, and the Owner must be able to add and remove them without another service.

- The address decides the Tenant, and a username is unique only within it. No sign-in crosses Tenants.
- The session is stored in the database and sent in a cookie that only its own address receives. Deactivating a user, resetting a password or changing a role therefore works at once.
- The web server passes `/api` to the API, so the cookie, the page and the API share one address.
- Roles are Owner and Kasir. One file in `packages/shared` says what each may do. The API checks the access level, never the role name, so roles can move to the database later without changing the checks.

We now keep password hashes and the lock after wrong passwords ourselves. There is no password reset by email: the Owner resets a user's password, and a script resets the Owner's.
