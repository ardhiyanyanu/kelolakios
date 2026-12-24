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
2. In the Railway dashboard, create an empty project named `kelolakios`.
3. In the repository folder, run `railway login`, then `railway link` and choose that project.
4. Run `railway config plan` and read the changes. Then run `railway config apply`.
5. In the settings of `api` and of `web`, under **Networking**, generate a domain.
6. Set the two keys under **Variables**.
7. Redeploy `api`, then `web`.
8. Create the Owner:

   ```bash
   railway ssh --service api node dist/seed-owner.js owner@example.com
   ```

The first deployments in step 4 fail, because the domains and keys do not exist yet. Step 7 fixes that.

## Changing the setup

Edit `.railway/railway.ts`, then run `railway config plan` and `railway config apply`. Do not change in the dashboard what the file sets.

## Backups

Railway does not back up a Hobby database until you schedule it. In the `postgres` service, open **Backups** and turn on a daily schedule. [V6](plan/V6%20-%20Go%20live%20at%20the%20counter.md) tests a restore before the shop relies on the app.
