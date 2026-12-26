// The Railway project. Setup and use: docs/deployment.md.
import {
  bucket,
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

  const files = bucket('files', {
    region: 'sin',
    // The API deletes files at the end of each day. This removes what it missed.
    expiryRules: [{ prefix: '', days: 2 }],
  });

  const api = service('api', {
    source: main,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/api/Dockerfile' },
    preDeploy: 'node dist/db/migrate.js',
    healthcheck: '/health',
    replicas: { [SINGAPORE]: 1 },
    env: {
      DATABASE_URL: db.env.DATABASE_URL,
      PORT: API_PORT,
      BUCKET_ENDPOINT: `\${{${files.name}.ENDPOINT}}`,
      BUCKET_NAME: `\${{${files.name}.BUCKET}}`,
      BUCKET_REGION: `\${{${files.name}.REGION}}`,
      BUCKET_ACCESS_KEY_ID: `\${{${files.name}.ACCESS_KEY_ID}}`,
      BUCKET_SECRET_ACCESS_KEY: `\${{${files.name}.SECRET_ACCESS_KEY}}`,
    },
  });

  const web = service('web', {
    source: main,
    build: { builder: 'DOCKERFILE', dockerfilePath: 'apps/web/Dockerfile' },
    healthcheck: '/',
    replicas: { [SINGAPORE]: 1 },
    // The sandbox. The wildcard for every other Tenant comes later: Railway
    // accepts a new domain only in the dashboard (docs/deployment.md, Domains).
    domains: [{ domain: 'kelolakios.ardhiyan.dev', port: 8080 }],
    env: {
      API_URL: `http://\${{api.RAILWAY_PRIVATE_DOMAIN}}:${API_PORT}`,
    },
  });

  return project('kelolakios', { resources: [db, files, api, web] });
});
