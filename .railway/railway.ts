// The Railway project. Setup and use: docs/deployment.md.
import {
  defineRailway,
  github,
  postgres,
  preserve,
  project,
  service,
} from 'railway/iac';

const SINGAPORE = 'asia-southeast1-eqsg3a';

/** Deploys on a merge to main, after the GitHub checks pass. */
const main = github('ardhiyanyanu/kelolakios', {
  branch: 'main',
  checkSuites: true,
});

export default defineRailway(() => {
  const db = postgres('postgres', { region: SINGAPORE });

  const api = service('api', {
    source: main,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/api/Dockerfile' },
    preDeploy: 'node dist/db/migrate.js',
    healthcheck: '/health',
    replicas: { [SINGAPORE]: 1 },
    env: {
      DATABASE_URL: db.env.DATABASE_URL,
      WEB_ORIGIN: 'https://${{web.RAILWAY_PUBLIC_DOMAIN}}',
      CLERK_SECRET_KEY: preserve(),
    },
  });

  const web = service('web', {
    source: main,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/web/Dockerfile' },
    healthcheck: '/',
    replicas: { [SINGAPORE]: 1 },
    env: {
      VITE_API_URL: 'https://${{api.RAILWAY_PUBLIC_DOMAIN}}',
      VITE_CLERK_PUBLISHABLE_KEY: preserve(),
    },
  });

  return project('kelolakios', { resources: [db, api, web] });
});
