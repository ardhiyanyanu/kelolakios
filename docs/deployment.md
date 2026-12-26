# Deployment

The app runs on Railway in Singapore as three services and a storage bucket, described in [.railway/railway.ts](../.railway/railway.ts):

| Service | Runs | Built from |
|---|---|---|
| `web` | the built web app, served by Caddy | [apps/web/Dockerfile](../apps/web/Dockerfile) |
| `api` | the NestJS API | [apps/api/Dockerfile](../apps/api/Dockerfile) |
| `postgres` | PostgreSQL | Railway's database |
| `files` | the files of Print Orders | Railway's storage bucket |

A merge to `main` deploys, after the GitHub checks pass. New migrations are applied before the new API starts. If a migration fails, the old API keeps running.

Only `web` has public addresses. It passes `/api` to `api` over the private network, and keeps the Host header, because the address decides the Tenant.

## Variables

`railway.ts` sets all of them. There are no keys to set by hand.

| Service | Variable | Value |
|---|---|---|
| `api` | `DATABASE_URL` | from `postgres` |
| `api` | `PORT` | 8080, where `web` looks for it |
| `api` | `BUCKET_ENDPOINT`, `BUCKET_NAME`, `BUCKET_REGION`, `BUCKET_ACCESS_KEY_ID`, `BUCKET_SECRET_ACCESS_KEY` | from `files` |
| `web` | `API_URL` | the private address of `api` |

## First setup

The code must be on `main` first. You need a Railway account on the Hobby plan, and the [Railway CLI](https://docs.railway.com/cli).

1. Give the [Railway GitHub App](https://github.com/apps/railway-app) access to this repository.
2. In the Railway dashboard, create an **empty** project named `kelolakios`. Do not use **Deploy from GitHub repo**: it creates one service that cannot build this repository.
3. In the repository folder, run `railway login`, then `railway link` and choose that project.
4. Run `railway config plan` and read the changes. Then run `railway config apply`.
5. Do [Domains](#domains).
6. In the settings of `api` and of `web`, check that **Wait for CI** is on. If it cannot be turned on, accept Railway's pending permission request in [GitHub](https://github.com/settings/installations).
7. [Create the Tenant](#create-a-tenant) `sandbox` at `kelolakios.ardhiyan.dev`.

## Domains

`web` has one custom domain, on port 8080: `kelolakios.ardhiyan.dev` for the sandbox. `api` has none: delete any public domain under its **Settings > Networking**.

If the DNS is at Cloudflare, set all records below to **DNS only**.

For the sandbox, copy the CNAME and TXT records that Railway shows to the DNS of `ardhiyan.dev`.

### Adding the wildcard domain (not done yet)

Every other Tenant needs `*.kelolakios.ardhiyan.dev`. Until it is there, only the sandbox has a working address. Railway does not accept a new custom domain from `railway.ts`, so the order matters:

1. In the dashboard, open **Settings > Networking** of `web` and add the **Custom Domain** `*.kelolakios.ardhiyan.dev` on port 8080. The Hobby plan allows two for each service.
2. Copy its records to the DNS: a CNAME, a second CNAME for `_acme-challenge`, and a TXT record. The free certificate of Cloudflare does not cover names this deep, and the `_acme-challenge` record must never be proxied.
3. Wait until Railway shows it as active. It can take an hour, sometimes longer.
4. Add `{ domain: '*.kelolakios.ardhiyan.dev', port: 8080 }` to `domains` of `web` in `railway.ts`. Then run `railway config plan`: it should show no change to domains.

## Moving from Clerk (V10)

The deployed database becomes the sandbox: its Tenant gets the short name `sandbox`, and its user becomes the Owner `owner`, without a password. The app is unavailable between steps 2 and 4.

1. Add the domains and their DNS records first, as in [Domains](#domains), because the certificates take time. Leave the public domain of `api` for step 5.
2. Merge to `main`.
3. Run `railway config plan`, read the changes, then `railway config apply`. This also removes the Clerk variables.
4. If `web` does not start by itself, run `railway redeploy --service web --from-source`.
5. Delete the public domain of `api`, and the generated `up.railway.app` domain of `web`. No Tenant has that address.
6. [Reset the password](#reset-the-password-of-an-owner) of `sandbox`, and sign in as `owner`.
7. Delete the application in the Clerk dashboard.

## Adding the storage bucket (V13)

The new API does not start without the bucket, so add it **before** merging:

1. On the branch of V13, run `railway config plan`. It should add the bucket `files` and the `BUCKET_` variables of `api`. It may also remove `CLERK_SECRET_KEY`, `WEB_ORIGIN` and `VITE_API_URL`, which are left from before V10 and not used. It should remove nothing else.
2. Run `railway config apply`.
3. Merge to `main`.

If you merge first, the new API fails its health check and the old one keeps running. Do steps 1 and 2 on `main`, then redeploy `api`.

## Create a Tenant

```bash
railway ssh --service api node dist/create-tenant.js maju "'Toko Maju'" owner maju.kelolakios.ardhiyan.dev
```

The values are the short name, the shop name, the username of the Owner and the full address. The extra quotes keep a shop name with a space together. The script prints a temporary password, which the Owner must change at the first sign-in. The address works at once when the [wildcard domain](#adding-the-wildcard-domain-not-done-yet) is there, because that covers it.

On your own computer, use `pnpm tenant:create` with an address such as `maju.localhost`.

## Reset the password of an Owner

```bash
railway ssh --service api node dist/reset-owner-password.js maju
```

It prints a temporary password, ends the lock after wrong passwords, and signs the Owner out everywhere. When a Tenant has more than one Owner, add the username at the end. The Owner resets the passwords of other users in the app, under **Pengguna**.

On your own computer, use `pnpm owner:reset`.

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| A domain answers 502, "Application failed to respond" | The domain has the wrong port. Set it to 8080. |
| A domain answers 404 from Railway | The TXT record is missing. |
| The app opens, but every action fails | `web` does not reach `api`. Check that `api` runs, and that `API_URL` of `web` ends in `:8080`. |
| "Tidak ada toko di alamat ini" | No Tenant has this address. Compare it with the table `tenant_hosts`. |
| The log of `api` says "BUCKET_NAME is not set" | The bucket is missing. See [Adding the storage bucket](#adding-the-storage-bucket-v13). |
| A merge does not deploy | The service has no deployment trigger, for example because the repository was connected before the Railway GitHub App was installed. Run `railway service source connect --service api --repo <owner>/kelolakios --branch main`, the same for `web`, then `railway config apply` to turn on Wait for CI. |

## Changing the setup

Edit `.railway/railway.ts`, then run `railway config plan` and `railway config apply`. Do not change in the dashboard what the file sets.

## Backups

Railway does not back up a Hobby database until you schedule it. In the `postgres` service, open **Backups** and turn on a daily schedule. [V6](plan/V6%20-%20Go%20live%20at%20the%20counter.md) tests a restore before the shop relies on the app.
