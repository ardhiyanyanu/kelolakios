// Import rules from docs/architecture.md. Change that page and this file together.

/** Which modules each API module may use. Same table as "Between modules". */
const allowedModules = {
  auth: [],
  'cash-session': [],
  expenses: ['cash-session'],
  stock: ['expenses'],
  'price-list': ['stock'],
  sales: ['price-list', 'stock', 'cash-session'],
  'design-jobs': ['cash-session'],
  'print-orders': ['auth', 'cash-session'],
  machines: ['stock', 'sales', 'design-jobs'],
  reports: [
    'sales',
    'design-jobs',
    'expenses',
    'stock',
    'cash-session',
    'machines',
  ],
  health: [],
};

const api = '^apps/api/src/';
const modules = `${api}modules/`;
const web = '^apps/web/src/';
const shared = '^packages/shared/';
const databasePackages =
  '/node_modules/(@nestjs/drizzle|drizzle-orm|drizzle-kit|pg|pg-pool)/';
const tests = '\\.(spec|test)\\.tsx?$';

const error = (name, comment, from, to) => ({
  name,
  severity: 'error',
  comment,
  from,
  to,
});

/** Files of one layer, with the module name captured as $1. */
const layer = (suffix) => ({
  path: `${modules}([^/]+)/.*\\.${suffix}\\.ts$`,
});

const moduleTableRules = Object.entries(allowedModules).map(([name, allowed]) =>
  error(
    `module-table-${name}`,
    `${name} may use only: ${allowed.join(', ') || 'no other module'}.`,
    { path: `${modules}${name}/`, pathNot: '\\.schema\\.ts$' },
    {
      path: modules,
      pathNot: `${modules}(${[name, ...allowed].join('|')})/`,
    },
  ),
);

export default {
  forbidden: [
    error('no-cycles', 'Dependencies never form a cycle.', {}, {
      circular: true,
    }),
    error(
      'no-unresolvable',
      'An import that cannot be found cannot be checked.',
      {},
      { couldNotResolve: true },
    ),

    // API layers
    error(
      'controller-layer',
      'A controller imports only its own service, shared and common.',
      layer('controller'),
      {
        path: api,
        pathNot: [`${modules}$1/[^/]+\\.service\\.ts$`, `${api}common/`],
      },
    ),
    error(
      'service-layer',
      'A service imports only its own repository and domain, services, shared, common and db/transaction.',
      layer('service'),
      {
        path: api,
        pathNot: [
          `${modules}$1/[^/]+\\.repository\\.ts$`,
          `${modules}$1/domain/`,
          `${modules}[^/]+/[^/]+\\.service\\.ts$`,
          `${api}common/`,
          `${api}db/transaction\\.ts$`,
        ],
      },
    ),
    error(
      'repository-layer',
      'A repository imports only the schema files of its own module, db and common.',
      layer('repository'),
      {
        path: [api, shared],
        pathNot: [
          `${modules}$1/[^/]+\\.schema\\.ts$`,
          `${api}db/`,
          `${api}common/`,
        ],
      },
    ),
    error(
      'schema-layer',
      'A schema file imports only schema files, shared, common and db/columns.',
      layer('schema'),
      {
        path: api,
        pathNot: [
          `${modules}[^/]+/[^/]+\\.schema\\.ts$`,
          `${api}common/`,
          `${api}db/columns\\.ts$`,
        ],
      },
    ),
    error(
      'domain-layer',
      'Domain code imports only domain files of its own module and shared.',
      { path: `${modules}([^/]+)/domain/`, pathNot: tests },
      { path: api, pathNot: `${modules}$1/domain/` },
    ),
    error(
      'domain-is-pure',
      'Domain code has no database, HTTP or NestJS.',
      { path: `${modules}[^/]+/domain/`, pathNot: tests },
      {
        path: [
          databasePackages,
          '/node_modules/(@nestjs/[^/]+|express)/',
          '^(node:)?https?$',
        ],
      },
    ),
    error(
      'only-repositories-query',
      'Only repositories, schema files and db use the database packages.',
      {
        path: api,
        pathNot: [`${api}db/`, '\\.(repository|schema)\\.ts$', tests],
      },
      { path: databasePackages },
    ),
    error(
      'only-repositories-use-db',
      'Inside modules, only repositories import db. Services may import db/transaction, and schema files db/columns.',
      { path: modules, pathNot: ['\\.(repository|service|schema)\\.ts$', tests] },
      { path: `${api}db/` },
    ),

    // API folders
    error(
      'module-boundary',
      'A module imports only the *.module.ts and *.service.ts of another module. A schema file may import another schema file.',
      { path: `${modules}([^/]+)/`, pathNot: '\\.schema\\.ts$' },
      {
        path: modules,
        pathNot: [
          `${modules}$1/`,
          `${modules}[^/]+/[^/]+\\.(module|service)\\.ts$`,
        ],
      },
    ),
    ...moduleTableRules,
    error(
      'module-not-in-table',
      'Add the module to the table in docs/architecture.md and to allowedModules.',
      {
        path: modules,
        pathNot: `${modules}(${Object.keys(allowedModules).join('|')})/`,
      },
      {},
    ),
    error(
      'common-has-no-business',
      'common does not import modules or db.',
      { path: `${api}common/` },
      { path: [modules, `${api}db/`] },
    ),
    error(
      'db-has-no-business',
      'db does not import modules.',
      { path: `${api}db/` },
      { path: modules },
    ),

    // Web features
    error(
      'feature-boundary',
      'A feature imports another feature only through its index.ts.',
      { path: `${web}features/([^/]+)/` },
      {
        path: `${web}features/`,
        pathNot: [`${web}features/$1/`, `${web}features/[^/]+/index\\.ts$`],
      },
    ),
    error(
      'feature-ui-to-api',
      'Pages and components call hooks, not api.',
      { path: `${web}features/[^/]+/(pages|components)/`, pathNot: tests },
      { path: `${web}features/[^/]+/api/` },
    ),
    error(
      'feature-hooks-to-ui',
      'Hooks do not import pages or components.',
      { path: `${web}features/[^/]+/hooks/` },
      { path: `${web}features/[^/]+/(pages|components)/` },
    ),
    error(
      'feature-api-to-rest',
      'The api folder does not import hooks, pages or components.',
      { path: `${web}features/[^/]+/api/` },
      { path: `${web}features/[^/]+/(hooks|pages|components)/` },
    ),
    error(
      'only-feature-api-calls-http',
      'Inside features, only the api folder uses the HTTP client.',
      {
        path: `${web}features/`,
        pathNot: [`${web}features/[^/]+/api/`, tests],
      },
      { path: `${web}lib/http-client\\.ts$` },
    ),
    error(
      'web-shared-ui-to-features',
      'components and lib do not import from features.',
      { path: `${web}(components|lib)/` },
      { path: `${web}features/` },
    ),

    // Between packages
    error(
      'shared-to-apps',
      'packages/shared imports nothing from apps.',
      { path: shared },
      { path: '^apps/' },
    ),
    error(
      'web-to-api',
      'The web app reaches the API over HTTP only.',
      { path: '^apps/web/' },
      { path: '^apps/api/' },
    ),
    error(
      'api-to-web',
      'The API does not import the web app.',
      { path: '^apps/api/' },
      { path: '^apps/web/' },
    ),
  ],
  options: {
    doNotFollow: { path: ['node_modules', '^packages/shared/dist/'] },
    // Also sees "import type", which does not exist in the compiled code.
    tsPreCompilationDeps: true,
    // Only this file defines a path alias (@/).
    tsConfig: { fileName: 'apps/web/tsconfig.app.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types', 'node', 'default'],
    },
  },
};
