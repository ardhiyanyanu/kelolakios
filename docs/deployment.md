# Deployment

The app runs on Railway in Singapore as three services, described in [.railway/railway.ts](../.railway/railway.ts):

| Service | Runs | Built from |
|---|---|---|
| `web` | the built web app, served by Caddy | [apps/web/Dockerfile](../apps/web/Dockerfile) |
| `api` | the NestJS API | [apps/api/Dockerfile](../apps/api/Dockerfile) |
| `postgres` | PostgreSQL | Railway's database |

A merge to `main` deploys, after the GitHub checks pass. New migrations are applied before the new API starts. If a migration fails, the old API keeps running.

## Variables

| Service | Variable | Value |
|---|---|---|
| `api` | `DATABASE_URL` | from `postgres`, set by `railway.ts` |
| `api` | `WEB_ORIGIN` | the address of `web`, set by `railway.ts` |
| `api` | `CLERK_SECRET_KEY` | **set by hand** |
| `web` | `VITE_API_URL` | the address of `api`, set by `railway.ts` |
| `web` | `VITE_CLERK_PUBLISHABLE_KEY` | **set by hand** |

Set the two keys in the Railway dashboard. Never put them in git.

The `VITE_` values are written into the web app when it is built, so redeploy `web` after changing one.

## First setup

The code must be on `main` first. You need a Railway account on the Hobby plan, and the [Railway CLI](https://docs.railway.com/cli).

1. Give the [Railway GitHub App](https://github.com/apps/railway-app) access to this repository.
2. In the Railway dashboard, create an **empty** project named `kelolakios`. Do not use **Deploy from GitHub repo**: it creates one service that cannot build this repository.
3. In the repository folder, run `railway login`, then `railway link` and choose that project.
4. Run `railway config plan` and read the changes. Then run `railway config apply`.
5. In the settings of `api` and of `web`, under **Networking**, generate a domain with port **8080**. Both listen on that port.
6. Set the two keys under **Variables**.
7. Build both again, so that they get the new addresses and keys:

   ```bash
   railway redeploy --service api --from-source
   railway redeploy --service web --from-source
   ```

   A plain redeploy, such as the **Redeploy** button, reuses the old build.
8. In the settings of `api` and of `web`, check that **Wait for CI** is on. If it cannot be turned on, accept Railway's pending permission request in [GitHub](https://github.com/settings/installations).
9. Create the Owner:

   ```bash
   railway ssh --service api node dist/seed-owner.js owner@example.com
   ```

The first deployments in step 4 fail, because the domains and keys do not exist yet. Step 7 fixes that.

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| A domain answers 502, "Application failed to respond" | The domain has the wrong port. Set it to 8080. |
| The web app calls `https://me/` | `web` was built before `api` had a domain. Build it again with `railway redeploy --service web --from-source`. |
| The browser blocks calls to the API (CORS) | `api` started before `web` had a domain. Deploy `api` again. |
| A merge does not deploy | The service has no deployment trigger, for example because the repository was connected before the Railway GitHub App was installed. Run `railway service source connect --service api --repo <owner>/kelolakios --branch main`, the same for `web`, then `railway config apply` to turn on Wait for CI. |
| "Akun ini tidak memiliki akses" for the Owner | The Owner is not in the production database. Run step 9. |

## Changing the setup

Edit `.railway/railway.ts`, then run `railway config plan` and `railway config apply`. Do not change in the dashboard what the file sets.

## Backups

Railway does not back up a Hobby database until you schedule it. In the `postgres` service, open **Backups** and turn on a daily schedule. [V6](plan/V6%20-%20Go%20live%20at%20the%20counter.md) tests a restore before the shop relies on the app.
