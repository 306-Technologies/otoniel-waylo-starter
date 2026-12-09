# syntax=docker/dockerfile:1

# Docs site (apps/docs). One shared site, not per tenant, with no secrets and no
# build args. Build context is the repository root. The build downloads Medusa's
# OpenAPI specs from GitHub and checks them against apps/docs/medusa-specs.lock.json.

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
 && apt-get install -y --no-install-recommends ca-certificates \
 && rm -rf /var/lib/apt/lists/*

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm fetch --network-concurrency 16

COPY . .
# The root package brings redocly, which bundles the specs. Its prepare script
# installs git hooks, which an image has no use for.
RUN npm pkg delete scripts.prepare \
 && pnpm install --offline --frozen-lockfile \
      --filter "@waylo-commerce/monorepo" --filter "@waylo-commerce/docs..."

RUN pnpm --filter @waylo-commerce/docs run build


FROM ${NODE_IMAGE} AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates tini \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

WORKDIR /app
# Standalone output keeps the repo layout, so the server finds the specs it
# traced (docs/specs/openapi/dist, apps/docs/.medusa) at the same relative paths.
COPY --from=builder /repo/apps/docs/.next/standalone ./
COPY --from=builder /repo/apps/docs/.next/static ./apps/docs/.next/static
RUN mkdir -p apps/docs/.next/cache && chown -R node:node apps/docs/.next
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/docs').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["tini", "--"]
CMD ["node", "apps/docs/server.js"]
