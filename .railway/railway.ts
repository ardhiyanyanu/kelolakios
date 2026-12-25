// The Railway project. Setup and use: docs/deployment.md.
import {
  defineRailway,
  github,
  postgres,
  project,
  service,
} from 'railway/iac';

/** The API listens here, on the private network only. */
const API_PORT = '8080';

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
      PORT: API_PORT,
    },
  });

  const web = service('web', {
    source: main,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/web/Dockerfile' },
    healthcheck: '/',
    replicas: { [SINGAPORE]: 1 },
    // The sandbox, and one address for every other Tenant.
    domains: [
      { domain: 'kelolakios.ardhiyan.dev', port: 8080 },
      { domain: '*.kelolakios.ardhiyan.dev', port: 8080 },
    ],
    env: {
      API_URL: `http://\${{api.RAILWAY_PRIVATE_DOMAIN}}:${API_PORT}`,
    },
  });

  return project('kelolakios', { resources: [db, api, web] });
});
