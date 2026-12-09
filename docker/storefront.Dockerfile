# syntax=docker/dockerfile:1

# Storefront image: the TanStack Start app (apps/web). Payload is its own image
# (cms.Dockerfile, ADR 0015). Build context is the repository root.
#
# NEXT_PUBLIC_* values are inlined into the bundle at build time (vite.config
# envPrefix), so they are build args. They are public by definition; never pass
# a secret here.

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
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc .pnpmfile.cjs ./
RUN pnpm fetch --network-concurrency 16

COPY . .
# The root prepare script installs git hooks, which an image has no use for.
RUN npm pkg delete scripts.prepare \
 && pnpm install --offline --frozen-lockfile --filter "@waylo-commerce/web..."

ARG NEXT_PUBLIC_MEDUSA_BACKEND_URL
ARG NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_BASE_URL
ARG NEXT_PUBLIC_DEFAULT_REGION=dk
ARG NEXT_PUBLIC_STORE_NAME="Waylo Commerce"
# Without NODE_ENV=production Vite compiles the server bundle with React's dev
# JSX runtime, and every page fails with "jsxDEV is not a function".
ENV NODE_ENV=production \
    NEXT_PUBLIC_MEDUSA_BACKEND_URL=${NEXT_PUBLIC_MEDUSA_BACKEND_URL} \
    NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY=${NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY} \
    NEXT_PUBLIC_BASE_URL=${NEXT_PUBLIC_BASE_URL} \
    NEXT_PUBLIC_DEFAULT_REGION=${NEXT_PUBLIC_DEFAULT_REGION} \
    NEXT_PUBLIC_STORE_NAME=${NEXT_PUBLIC_STORE_NAME}

RUN NODE_OPTIONS=--max-old-space-size=4096 \
    pnpm --filter "@waylo-commerce/web..." run build


# Nitro's node-server output bundles its dependencies, so the runtime needs
# only .output and Node.
FROM ${NODE_IMAGE} AS runtime
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates tini \
 && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

WORKDIR /app
COPY --from=builder /repo/apps/web/.output ./.output
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/favicon.ico').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
ENTRYPOINT ["tini", "--"]
CMD ["node", ".output/server/index.mjs"]
