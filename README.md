# KelolaKios

A web app that runs the business side of a photocopy and creative design shop: point of sale, design jobs, stock and simple finance. The screens are in Indonesian.

## Status

Version 1 is being built. The [implementation plan](docs/plan/README.md) shows what is done.

## Setup

You need Node 24 (24.15 or newer), pnpm 12 and Docker.

You also need a [Clerk](https://dashboard.clerk.com) application:

- turn on Google as the only sign-in method;
- set **Access mode** to **Invite-only**;
- invite the Owner's Google address on the **Users** page.

```bash
pnpm install
cp .env.example .env
docker compose up -d --wait
pnpm db:migrate
pnpm seed:owner owner@example.com   # the Owner's Google address
pnpm dev
```

Before `pnpm db:migrate`, put the two keys from Clerk's **API keys** page into `.env`.

Open the `Local` address that Vite prints, normally http://localhost:5173. The API runs on http://localhost:3000; change `PORT` in `.env` if that port is taken. http://localhost:3000/health shows whether the API can reach the database.

If the database is running but does not answer, check your VPN. Some VPNs block connections to Docker containers.

Chrome offers to install the app only from a built copy. To try that, run these, the last two in separate terminals:

```bash
pnpm build
pnpm --filter @kelolakios/api dev
pnpm --filter @kelolakios/web preview
```

## Commands

Run these in the repository root.

| Command | Does |
|---|---|
| `pnpm dev` | starts the API and the web app, and reloads on changes |
| `pnpm build` | builds everything into `dist/` folders |
| `pnpm test` | runs all tests; the database must be running |
| `pnpm lint` | checks the code with oxlint and the import rules with dependency-cruiser |
| `pnpm typecheck` | checks the types |
| `pnpm db:generate` | writes a migration from changes in the `*.schema.ts` files |
| `pnpm db:migrate` | applies new migrations to the database |
| `pnpm seed:owner <email>` | creates the Tenant and its Owner; with a new email, moves access to it |

The tests use their own database, `kelolakios_test`, and create it when it is missing.

## Stack

- API: NestJS, TypeScript, PostgreSQL, Drizzle
- Web: React, Vite, Tailwind CSS, shadcn/ui, installable as a PWA
- Sign-in: Clerk with Google
- Hosting: Railway

## Documents

- [Version 1 spec](docs/spec.md): features, build order and open questions
- [Implementation plan](docs/plan/README.md): steps in order, each with a deliverable and a check
- [UI design](docs/design.md): layout, behaviour and Indonesian labels
- [Code structure](docs/architecture.md): folders, modules, layers and import rules
- [Glossary](GLOSSARY.md): the meaning of each business term
- [Deployment](docs/deployment.md): the Railway setup and its variables
- [Decision records](docs/adr/): why the main choices were made
