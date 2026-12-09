# syntax=docker/dockerfile:1

# CMS image: the Payload admin and REST API (ADR 0015), admin at /admin.
# Build context is the repository root.

ARG NODE_IMAGE=node:22-bookworm-slim@sha256:de170b39439eb0e5a3444ad7d60b015614a381e10fecae2e30ec9e735122f38d

FROM ${NODE_IMAGE} AS base
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NPM_CONFIG_UPDATE_NOTIFIER=false \
    NEXT_TELEMETRY_DISABLED=1 \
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
 && pnpm install --offline --frozen-lockfile --filter "@waylo-commerce/cms..."

RUN NODE_OPTIONS=--max-old-space-size=4096 \
    pnpm --filter "@waylo-commerce/cms..." run build

# Full app rather than Next's standalone output: the release step runs the
# Payload CLI, which needs the config source and migrations. Turbopack points
# server externals (pg, pino) at the build's pnpm store through symlinks in
# .next/node_modules, so those are replaced with real copies. The copies resolve
# their own dependencies from the hoisted node_modules (.npmrc shamefully-hoist).
# Scoped externals (@aws-sdk/client-s3-<hash>) sit one level down, so links are
# found at both depths; a missed one stays a broken link and the S3 adapter
# fails at runtime.
RUN pnpm --filter @waylo-commerce/cms deploy --prod /deploy \
 && rm -rf /deploy/.next \
 && cp -a apps/cms/.next /deploy/.next \
 && rm -rf /deploy/.next/cache \
 && cd apps/cms/.next/node_modules \
 && for link in $(find . -mindepth 1 -maxdepth 2 -type l); do \
      rm "/deploy/.next/node_modules/$link" \
      && cp -rL "$link" "/deploy/.next/node_modules/$link" || exit 1; \
    done \
 && ! find /deploy/.next/node_modules -type l | grep -q .


FROM ${NODE_IMAGE} AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates tini \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

WORKDIR /app
# Code and node_modules stay root-owned; the app user can only write .next,
# where Next keeps its cache.
COPY --from=builder /deploy ./
RUN mkdir -p .next/cache && chown -R node:node .next
COPY --chmod=0755 docker/cms-entrypoint.sh /usr/local/bin/cms-entrypoint
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/admin/login').then(r=>process.exit(r.status<500?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["tini", "--", "cms-entrypoint"]
CMD ["./node_modules/.bin/next", "start"]
