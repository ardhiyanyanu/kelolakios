# Build from the repository root: docker build -f apps/web/Dockerfile .
FROM node:24-slim AS build
WORKDIR /repo
RUN corepack enable
COPY . .
# Vite writes these into the files it builds. Both are public values.
ARG VITE_API_URL
ARG VITE_CLERK_PUBLISHABLE_KEY
RUN test -n "$VITE_API_URL" && test -n "$VITE_CLERK_PUBLISHABLE_KEY" \
 || { echo "Set VITE_API_URL and VITE_CLERK_PUBLISHABLE_KEY"; exit 1; }
RUN pnpm install --frozen-lockfile \
 && pnpm --filter @kelolakios/shared build \
 && pnpm --filter @kelolakios/web build

FROM caddy:2-alpine
COPY apps/web/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /repo/apps/web/dist /srv
