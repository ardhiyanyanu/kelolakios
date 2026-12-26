# Code structure

Code is grouped by module first, then split by layer inside each module.

## Repository

One repository using pnpm workspaces.

```
kelolakios/
├── apps/
│   ├── api/                      NestJS
│   │   ├── src/
│   │   │   ├── modules/          one folder per module
│   │   │   ├── db/               connection, transaction helper, migrations
│   │   │   └── common/           code with no business meaning
│   │   └── test/                 end-to-end tests
│   └── web/                      React + Vite PWA
│       └── src/
│           ├── features/         one folder per module
│           ├── components/       UI with no business meaning
│           └── lib/              HTTP client (http-client.ts), access of the signed-in user
├── packages/
│   └── shared/                   request and response schemas, price calculation, access of each role
├── docs/
└── docker-compose.yml            local PostgreSQL
```

## API modules

```
modules/sales/
├── sales.module.ts               wiring, exports SalesService only
├── sales.controller.ts
├── sales.service.ts
├── sales.repository.ts
├── sales.schema.ts               Drizzle tables owned by this module
├── domain/                       pure calculations, when needed
└── sales.service.spec.ts         tests sit beside the file they test
```

### Layers

| Layer | Does | May import |
|---|---|---|
| Controller | HTTP: validates the request, reads the Tenant ID, calls the service | its own service, `shared`, `common` |
| Service | business rules and transactions | its own repository and `domain`, other modules' services, `shared`, `common`, `db/transaction` |
| Repository | the only layer that queries the database, always filtered by Tenant ID | schema files, `db`, `common` |
| Domain | calculations with no database, HTTP or NestJS | other `domain` files, `shared` |
| Schema | Drizzle tables | schema files, `shared`, `common`, `db/columns` |

Calls go one way: controller → service → repository.

`common` does not import modules or `db`, and `db` does not import modules.

Calculations that the web app also needs, such as price calculation, go in `packages/shared`.

### Between modules

- A module imports only the `*.module.ts` and `*.service.ts` of another module.
- A module reads and writes only its own tables. A schema file may import another schema file to declare a foreign key.
- Dependencies never form a cycle.
- When one action spans modules, such as a Sale that also reduces stock, the service that starts it opens one transaction and passes it to the other services.

| Module | Owns | May use |
|---|---|---|
| `auth` | users and their sessions, Tenants with their addresses and shop details, sign-in and access guards | none |
| `cash-session` | Cash Sessions and cash entries | none |
| `expenses` | Expenses and their categories | `cash-session` |
| `stock` | Goods and Material items, quantities, adjustments | `expenses` |
| `price-list` | Services, selling prices, Material and Clicks used, Categories | `stock` |
| `sales` | Sales, Voids, Discounts | `price-list`, `stock`, `cash-session` |
| `design-jobs` | Design Jobs, Down Payments, statuses, Clicks used | `cash-session` |
| `print-orders` | Print Orders and their files in the storage bucket | `auth`, `cash-session` |
| `machines` | Machines, Meter Readings, confirmed Waste | `stock`, `sales`, `design-jobs` |
| `reports` | no tables | `sales`, `design-jobs`, `expenses`, `stock`, `cash-session`, `machines` |
| `health` | no tables | none |

No module that `machines` uses may use it. `price-list`, `sales`, `expenses` and `design-jobs` therefore refer to a Machine only by a foreign key that includes the Tenant ID.

A new module or dependency between modules is added to this table, and to `.dependency-cruiser.mjs`, in the same change.

The `auth` guards are registered for the whole app, so controllers do not import them. They read the Tenant ID through a decorator in `common`.

Routes for customers, who do not sign in, are marked `@Public()` and are only in `customer-orders.controller.ts`. They take the Tenant from the address, through `AuthService`.

Only `file-storage.service.ts` uses the storage bucket.

Every route states what it needs with `@Access('<module>', 'read' | 'write')` from `common/access.ts`. A route that states nothing is refused. The rights of each role are in `packages/shared/src/access.ts`; no other code looks at the name of a role to decide access. In the web app, `useAccess()` from `lib/access.tsx` asks the same file what to hide.

A record that names its user stores the username, with a foreign key made by `enteredByUser()` from `auth.schema.ts`. Other modules therefore never read the users table.

## Web features

```
features/sales/
├── index.ts                      what other features may import
├── pages/
├── components/
├── hooks/                        state and behaviour
└── api/                          the only folder that calls the API
```

- Calls go one way: pages and components → hooks → `api`.
- A feature imports another feature only through its `index.ts`.
- `components/` and `lib/` do not import from `features/`.

## Shared package

`packages/shared` imports nothing from `apps/`.

## File names

Kebab-case, with the role as a suffix: `cash-session.service.ts`. Module and feature folders use the same names in both apps.

## Enforcement

[dependency-cruiser](https://github.com/sverweij/dependency-cruiser) checks the import rules on this page, including cycles. `pnpm lint` and CI run it, and a violation fails the build.

The check is set up when the project is scaffolded, before the first feature. It is proven by adding a forbidden import and seeing it fail.

Imports cannot show some rules, so code review covers them: the Tenant filter in queries, and keeping business rules out of controllers and repositories.
