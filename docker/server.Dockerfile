# syntax=docker/dockerfile:1

# Medusa API image. One build, two targets that differ only in worker mode:
#   docker build -f docker/server.Dockerfile --target server .
#   docker build -f docker/server.Dockerfile --target worker .
# Build context is the repository root (the lockfile and workspace live there).

ARG NODE_IMAGE=node:22-bookworm-slim@sha256:de170b39439eb0e5a3444ad7d60b015614a381e10fecae2e30ec9e735122f38d

FROM ${NODE_IMAGE} AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /repo


FROM base AS builder
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 make g++ ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Dependencies keyed on the lockfile only, so a source change reuses this layer.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm fetch --network-concurrency 16

COPY . .
# The root prepare script installs git hooks, which an image has no use for.
RUN npm pkg delete scripts.prepare \
 && pnpm install --offline --frozen-lockfile --filter "@waylo-commerce/api..."

# medusa-config.ts is evaluated during `medusa build`. These placeholders never
# reach the runtime stage and nothing here connects to a database.
ENV DATABASE_URL=postgres://build:build@127.0.0.1:5432/build \
    STORE_CORS=http://localhost \
    ADMIN_CORS=http://localhost \
    AUTH_CORS=http://localhost

# The admin bundle needs more heap than V8 picks on a small host.
RUN NODE_OPTIONS=--max-old-space-size=4096 \
    pnpm --filter "@waylo-commerce/api..." run build

# pnpm deploy turns workspace:* dependencies into real packages, so the compiled
# server runs without the monorepo.
RUN pnpm --filter @waylo-commerce/api deploy --prod /deploy \
 && mkdir -p /deploy/app \
 && cp -a apps/api/.medusa/server/. /deploy/app/ \
 && mv /deploy/node_modules /deploy/app/node_modules


FROM ${NODE_IMAGE} AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates tini \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=9000
WORKDIR /app
# Owned by the app user: `medusa db:migrate` creates migrations folders inside
# installed Medusa modules, so node_modules must be writable.
COPY --from=builder --chown=node:node /deploy/app ./
COPY --chmod=0755 docker/api-entrypoint.sh /usr/local/bin/api-entrypoint
COPY --chmod=0755 docker/migrate-tenants.sh /usr/local/bin/migrate-tenants
USER node
EXPOSE 9000
ENTRYPOINT ["tini", "--", "api-entrypoint"]
CMD ["./node_modules/.bin/medusa", "start"]


FROM runtime AS worker
ENV MEDUSA_WORKER_MODE=worker
HEALTHCHECK --interval=30s --timeout=5s --start-period=120s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"


FROM runtime AS server
ENV MEDUSA_WORKER_MODE=server
HEALTHCHECK --interval=30s --timeout=5s --start-period=180s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
