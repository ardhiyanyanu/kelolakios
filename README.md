# KelolaKios

A web app that runs the business side of a photocopy and creative design shop: point of sale, design jobs, stock and simple finance. The screens are in Indonesian.

## Status

Version 1 and three later steps (Machines, new look, Print Orders) are being built. The [implementation plan](docs/plan/README.md) shows what is done.

## Setup

You need Node 24 (24.15 or newer), pnpm 12 and Docker.

```bash
pnpm install
cp .env.example .env
docker compose up -d --wait
pnpm db:migrate
pnpm tenant:create sandbox "Toko Contoh" owner sandbox.localhost
pnpm dev
```

Open http://sandbox.localhost:5173 and sign in as `owner` with the temporary password that `pnpm tenant:create` prints. The address decides the Tenant. To try a second one, create it with another address that ends in `.localhost`.

If your database is from before usernames, skip `pnpm tenant:create` and run `pnpm owner:reset sandbox`.

The page for customers is http://sandbox.localhost:5173/pesan. It accepts orders while a Cash Session is open.

If your `.env` is from before Print Orders, copy the `BUCKET_` lines from `.env.example`.

The API runs on http://localhost:3000, and the web app passes `/api` to it; change `PORT` in `.env` if that port is taken. http://localhost:3000/health shows whether the API can reach the database.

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
| `pnpm test` | runs all tests; the database and the file storage must be running |
| `pnpm lint` | checks the code with oxlint and the import rules with dependency-cruiser |
| `pnpm typecheck` | checks the types |
| `pnpm db:generate` | writes a migration from changes in the `*.schema.ts` files |
| `pnpm db:migrate` | applies new migrations to the database |
| `pnpm tenant:create <short name> "<shop name>" <username> <address>` | creates a Tenant with its Owner, and prints a temporary password |
| `pnpm owner:reset <short name> [<username>]` | gives an Owner a new temporary password |

The tests use their own database, `kelolakios_test`, and create it when it is missing. They also have their own bucket.

## Stack

- API: NestJS, TypeScript, PostgreSQL, Drizzle, S3 storage for files
- Web: React, Vite, Tailwind CSS, shadcn/ui, installable as a PWA
- Sign-in: username and password, with the NestJS authentication and authorization packages
- Hosting: Railway

## Documents

- [Spec](docs/spec.md): features, build order and open questions
- [Implementation plan](docs/plan/README.md): steps in order, each with a deliverable and a check
- [UI design](docs/design.md): layout, behaviour and Indonesian labels
- [Code structure](docs/architecture.md): folders, modules, layers and import rules
- [Glossary](GLOSSARY.md): the meaning of each business term
- [Deployment](docs/deployment.md): the Railway setup and its variables
- [Decision records](docs/adr/): why the main choices were made
