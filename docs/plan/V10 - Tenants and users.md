# V10 - Tenants and users

**Goal:** each shop has its own address, and its users sign in with a username and password, with access set by their role.

**Order:** after V7 to V9, and before V6. V6 then never sets up Clerk for production.

**You need:**
- access to the DNS records of `ardhiyan.dev`;
- V7 to V9 merged;
- no data in the deployed database that you need to keep.

## Decisions

Step 10.1 moves these into the spec, the glossary and an ADR.

### Tenants and addresses

- `kelolakios.ardhiyan.dev` is the sandbox Tenant. Its short name is `sandbox`.
- Other Tenants use `<name>.kelolakios.ardhiyan.dev`, covered by one wildcard domain.
- A Tenant can have more than one full address, so that `<name>.kelolakios.id` can be added later.
- The address decides the Tenant. A user cannot sign in on the address of another Tenant.
- All Tenants share one deployment and one database. The sandbox is for practice and demos. It does not protect other Tenants from a bad release.
- Each real shop gets its own Tenant before it goes live.
- Tenants are created by a script only. No sign-in crosses Tenants.

### Sign-in

- The app handles username and password itself, using the first-party NestJS authentication packages. Clerk and Google sign-in are removed in one release.
- A username is unique within its Tenant. It has 3 to 30 characters: lower-case letters, digits, `.`, `-` and `_`.
- A password has at least 8 characters and is stored only as a hash.
- 5 wrong passwords in a row lock that username for 15 minutes.
- The Owner types a temporary password when creating a user or resetting a password. The user must change it at the next sign-in.
- A forgotten Owner password is reset by a script.
- A sign-in lasts 30 days on a device, renewed while it is used. The session is stored in the database and sent in a secure cookie.
- The web server passes `/api` to the API, so each address is complete by itself.

### Roles and access

- The roles are Owner and Kasir. A user has one role.
- Access to each module is `none`, `read` or `write` (read and write).
- One file in `packages/shared` states each role's access to each module. There is no screen to edit it. The database stores only the role name.
- The API checks the access level, never the role name. The web app uses the same file to hide what a user cannot open.
- A new role is a change to that file. Moving roles to the database later does not change the checks.

| Module | Covers | Owner | Kasir |
|---|---|---|---|
| `sales` | Sales, receipts, Void | write | write |
| `cash-session` | open, close, cash-in and cash-out, past sessions | write | write |
| `design-jobs` | jobs, Payments, statuses | write | write |
| `price-list` | Services, Goods, prices | write | read |
| `stock` | quantities, movements, low-stock warnings | write | read |
| `expenses` | Expenses and categories | write | none |
| `reports` | all reports and exports | write | none |
| `shop` | shop details, Down Payment percentage | write | read |
| `users` | user management | write | none |

### Users

- A user is deactivated, never deleted. Deactivating, resetting a password or changing a role ends that user's sessions.
- The last active Owner cannot be deactivated or given another role.
- A username is never reused within its Tenant.

## Step 10.1: Write the decisions down

- Add `docs/adr/0006`: own username and password sign-in. Mark ADR 0002 as replaced by it.
- Note in ADR 0001 that more than one Tenant now uses the app.
- Update the spec (scope, sign-in, "Not in version 1", which now excludes the cashier role), the glossary (Tenant, Owner, Kasir, Role) and `docs/architecture.md`.
- Update V6 to remove Clerk production and Google credentials, and to create the shop's own Tenant.

**Deliverable:** documents that agree with this plan.

**Check:**
1. Read the changes. The access table is what you want.

## Step 10.2: One address for web and API

- The web server passes `/api` to the API over Railway's private network. The development server does the same.
- The web app calls `/api`. Remove `VITE_API_URL`, the API's public domain and the CORS setting.
- The PWA never caches `/api`.
- Point `kelolakios.ardhiyan.dev` to `web`. Keep Clerk working at this address until step 10.3.

**Deliverable:** the app at `kelolakios.ardhiyan.dev`.

**Check:**
1. After the merge, sign in there and record a Sale.
2. Open the old API address. It no longer answers.

## Step 10.3: Username and password sign-in

- Add a short name to each Tenant, and a table of its full addresses.
- Replace email and the Clerk ID on users with username, password hash, role and active.
- The migration makes the existing Tenant `sandbox` and its user the Owner, named `owner`, without a password.
- Add the sign-in page, sign-out, the forced password change, the session cookie, the lock and a check of the request's origin.
- Add scripts to create a Tenant (short name, shop name, Owner username, address) and to reset an Owner's password. Each prints a temporary password. They replace `seed:owner`.
- Remove Clerk from both apps, the environment variables, the Dockerfiles and `.railway/railway.ts`.
- Change the end-to-end tests to sign in without Clerk.

**Deliverable:** sign-in without Clerk.

**Check:**
1. Run the reset script for `sandbox`, sign in as `owner`, and change the password.
2. Enter a wrong password 5 times. The right password is then refused until the lock ends.
3. Create a second Tenant locally. Its Owner cannot sign in at `sandbox.localhost`.
4. A session cookie copied to the other Tenant's address is refused.
5. Open an address that belongs to no Tenant. It says so in Indonesian.

## Step 10.4: Access by role

- Add the role file and one access check for the whole API. A route that states no access level is refused.
- Every route states its module and level.
- The web app hides menu entries, tabs and buttons that the user cannot use.

**Deliverable:** a Kasir sees and does only what the table allows.

**Check:**
1. Run `pnpm test`. A test tries each module with each role.
2. Sign in as a test Kasir. Biaya and Laporan are not in the menu, and their addresses are refused.
3. As Kasir, sell, Void and take a Design Job Payment. Each works. Prices cannot be changed.

## Step 10.5: User management

- Add **Pengguna** to the Admin menu: list, add, change role, reset password, deactivate and reactivate.

**Deliverable:** the Owner manages users without a script.

**Check:**
1. Add a Kasir. Sign in as them on a phone, and change the temporary password.
2. Deactivate them. The phone is signed out at its next action.
3. Try to deactivate yourself as the only Owner. It is refused.

## Step 10.6: Who did it

Only stock movements record a user today.

- Record the user on every Sale, Void, Cash Session opening and closing, Cash Entry, Design Job Payment, refund and Expense.
- Show the username in their lists and histories, also where stock shows an email today.
- Records made before this step show no user.

**Deliverable:** each money record names its user.

**Check:**
1. As Kasir, sell and then Void. Both show the Kasir's username.

## Step 10.7: More Tenants

- Add the wildcard domain `*.kelolakios.ardhiyan.dev` to `web`, with the DNS records Railway asks for.
- Write in `docs/deployment.md` how to create a Tenant and reset a password.

**Deliverable:** a second shop address with no extra setup.

**Check:**
1. Create a Tenant with the script. Its address opens with a valid certificate, and its Owner signs in.
2. It shows none of the sandbox's data.

## Later: `kelolakios.id`

Railway Hobby allows 2 custom domains for each service. The sandbox address and the wildcard use both. Adding `kelolakios.id` addresses needs one of these, to be chosen then:
- the Pro plan;
- a second `web` service that holds the new domains.

## Done when

The sandbox and one other Tenant each have an Owner and a Kasir signing in at their own address, and Clerk is gone.
