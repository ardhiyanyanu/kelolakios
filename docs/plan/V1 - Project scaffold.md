# V1 - Project scaffold

**Goal:** an empty but running app, with the rules in [architecture.md](../architecture.md) enforced from the first line of code.

**You need:** Node 24, pnpm and Docker on your computer.

## Step 1.1: Workspace and both apps

- Set up pnpm workspaces with `apps/api` (NestJS), `apps/web` (React, Vite) and `packages/shared`, all TypeScript in strict mode.
- Set up Tailwind CSS and shadcn/ui with the colours in [design.md](../design.md).
- Add root commands `pnpm dev`, `pnpm build`, `pnpm test`, `pnpm lint` and `pnpm typecheck`.
- Add `.gitignore`, `.env.example` and setup instructions in the README.

**Deliverable:** both apps start with one command.

**Check:**
1. Follow only the README on a fresh clone, then run `pnpm dev`.
2. Open the web address it prints. A page in Indonesian shows the name KelolaKios.
3. Run `pnpm test`, `pnpm typecheck` and `pnpm build`. All succeed.

## Step 1.2: Database

- Add `docker-compose.yml` with PostgreSQL, Drizzle, migrations and `pnpm db:migrate`.
- Add the transaction helper in `db/`.
- Add `GET /health`, which reports whether the API can reach the database.

**Deliverable:** the API connects to a local database.

**Check:**
1. Run `docker compose up -d`, `pnpm db:migrate` and `pnpm dev`.
2. Open `/health`. It reports the database as up.
3. Stop the database with `docker compose stop` and reload. It reports the database as down.

## Step 1.3: Enforce the layer rules

- Configure dependency-cruiser with the layer, module, web feature and shared package rules in `architecture.md`, including cycles.
- Run it in `pnpm lint`.
- Test each rule once with a temporary forbidden import.

**Deliverable:** breaking a rule fails `pnpm lint`.

**Check:**
1. Run `pnpm lint`. It passes.
2. In any controller, import a repository or the database connection, and run `pnpm lint` again. It fails and names the broken rule.
3. Undo the change.

## Step 1.4: Checks on every pull request

- Add a GitHub Actions workflow that runs lint, typecheck, test and build, with PostgreSQL available to tests.

**Deliverable:** each pull request shows pass or fail.

**Check:**
1. Open the pull request for this step. The check is green.
2. Push the forbidden import from step 1.3. The check turns red.
3. Remove it. The check turns green again.

## Done when

All four checks pass and the README setup instructions work on a fresh clone.
