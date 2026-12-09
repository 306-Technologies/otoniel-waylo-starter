# Deployment

Operating procedures (deploy, rollback, restore, secrets, incidents) are in [runbooks/](runbooks/README.md). Values in the tables below come from the secrets store, not env files.

How a tenant runs in production: five images built by GitHub Actions, pushed to GHCR, and run on Coolify. Addresses, domains, and credentials live in GitHub secrets and Coolify, never in this repo.

To ship a release, see [release.md](release.md).

## Images

| Image | Dockerfile | Runs | Port |
|---|---|---|---|
| `waylo-commerce-server` | `docker/server.Dockerfile`, target `server` | Medusa API and admin (`MEDUSA_WORKER_MODE=server`) | 9000 |
| `waylo-commerce-worker` | `docker/server.Dockerfile`, target `worker` | Subscribers, scheduled jobs, queued workflow steps (`MEDUSA_WORKER_MODE=worker`, admin off) | 9000, health only |
| `waylo-commerce-storefront` | `docker/storefront.Dockerfile` | TanStack Start storefront (`apps/web`) | 3000 |
| `waylo-commerce-cms` | `docker/cms.Dockerfile` | Payload CMS (`apps/cms`), admin at `/admin` ([0015](adr/0015-payload-runs-as-its-own-app.md)) | 3000 |
| `waylo-commerce-docs` | `docker/docs.Dockerfile` | Docs site and API reference (`apps/docs`) | 3000 |

Server and worker are one build with two targets, so they always run the same code.

Each build pushes the commit SHA tag. The `deploy` tag (what Coolify runs) moves only after all five images built.

## Pipeline

`.github/workflows/deploy.yml` runs on every push to `deploy` (production) or `staging` (staging), and by hand from those branches only. Each branch has its own GitHub environment and image tag (the branch name); everything below applies to both:

1. Builds server and worker, the storefront, the CMS, and the docs site in parallel, and pushes them to GHCR by commit SHA.
2. Checks every Coolify setting, then moves the server's `deploy` tag and redeploys the server, waiting for it to finish (it runs the migrations).
3. Only then moves the worker, storefront, CMS and docs `deploy` tags and redeploys them.

Release by fast-forwarding `deploy` to the commit on `main` you want live. Migrations only go forward, so every migration must work with the code before and after it, and a rollback can't go past a migration.

Roll back by pointing `deploy` at an earlier commit's images and redeploying in Coolify:

```sh
docker buildx imagetools create --tag ghcr.io/<owner>/waylo-commerce-server:deploy ghcr.io/<owner>/waylo-commerce-server:<sha>
```

(the same for `-worker`, `-storefront`, `-cms` and `-docs`).

Setup in GitHub:
- A `production` environment limited to the `deploy` branch and a `staging` environment limited to the `staging` branch (Settings > Environments), with required reviewers if a person should approve each release. The storefront build and the release job run in it, so a release asks for approval twice.
- Protect the `deploy` branch: no force pushes, and only release managers can push.
- The secrets and variables below go in that environment, not the repository, so no other workflow can read them.

| Name | Kind | Value |
|---|---|---|
| `COOLIFY_URL` | secret | Coolify base URL, `https://`, no trailing slash |
| `COOLIFY_TOKEN` | secret | A Coolify API token used only for deploys |
| `COOLIFY_SERVER_UUID` | variable | Server application UUID |
| `COOLIFY_WORKER_UUID` | variable | Worker application UUID |
| `COOLIFY_STOREFRONT_UUID` | variable | Storefront application UUID |
| `COOLIFY_CMS_UUID` | variable | CMS application UUID |
| `COOLIFY_DOCS_UUID` | variable | Docs site application UUID |
| `NEXT_PUBLIC_MEDUSA_BACKEND_URL` | variable | Public API URL |
| `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` | variable | Storefront publishable key (public by design) |
| `NEXT_PUBLIC_BASE_URL` | variable | Public storefront URL |
| `NEXT_PUBLIC_DEFAULT_REGION` | variable | Default country code, for example `dk` |
| `NEXT_PUBLIC_STORE_NAME` | variable | Store name in the header and titles |

`NEXT_PUBLIC_*` values are baked into the storefront image at build time, and show in the Actions log and the image config. They are public by design (the publishable key too), but they name the store, so keep the GHCR packages private. Changing one needs a new build, not just a restart.

## Coolify resources, per tenant

1. **PostgreSQL** and **Redis**, from Coolify's database resources. Use their internal URLs. Each tenant gets its own Redis: Medusa's workflow engine writes keys without the tenant prefix.
2. **Server**: Docker image `ghcr.io/<owner>/waylo-commerce-server:deploy`, port 9000, health check `/health`, domain for the API and admin.
3. **Worker**: Docker image `ghcr.io/<owner>/waylo-commerce-worker:deploy`, no domain.
4. **Storefront**: Docker image `ghcr.io/<owner>/waylo-commerce-storefront:deploy`, port 3000, health check `/favicon.ico`, domain for the store.
5. **CMS**: Docker image `ghcr.io/<owner>/waylo-commerce-cms:deploy`, port 3000, health check `/admin/login`, domain for the CMS.
6. **Docs**: Docker image `ghcr.io/<owner>/waylo-commerce-docs:deploy`, port 3000, health check `/docs`, domain for the docs. No environment variables.

The GHCR packages are private, so the server needs a GHCR login with a token that can only read packages (`docker login ghcr.io` on the server), or Coolify can't pull the images.

### Server and worker environment

| Variable | Server | Worker |
|---|---|---|
| `DATABASE_URL` | internal Postgres URL, ending `?sslmode=disable` | same |
| `REDIS_URL` | internal Redis URL | same |
| `TENANT_ID` | tenant slug (required in production with Redis) | same |
| `JWT_SECRET`, `COOKIE_SECRET` | 32+ random characters each, different | same values |
| `STORE_CORS` | storefront URL | same |
| `ADMIN_CORS`, `AUTH_CORS` | API URL (add the storefront URL to `AUTH_CORS`) | same |
| `RUN_MIGRATIONS` | `true` | unset |
| `S3_BUCKET`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | S3-compatible storage for uploads; use the internal endpoint | same |
| `S3_FILE_URL` | public media domain the bucket is served from | same |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | the collector's OTLP/HTTP URL ([observability.md](observability.md)) | same |
| `DATABASE_POOL_MAX` | optional connection cap per process ([runbooks/database.md](runbooks/database.md)) | same |

`?sslmode=disable` matters: Medusa assumes SSL for any database host that isn't `localhost`, and Coolify's internal Postgres doesn't speak it. Without it, migrations time out with no TLS error.

### CMS environment

| Variable | Value |
|---|---|
| `PAYLOAD_DATABASE_URL` | internal Postgres URL for the `payload` role ([0014](adr/0014-payload-runs-inside-the-storefront.md)) |
| `PAYLOAD_SECRET` | 32+ random characters |
| `PAYLOAD_SERVER_URL` | public CMS URL, for example `https://cms.example.com` |
| `RUN_MIGRATIONS` | `true` |
| `PAYLOAD_ALLOW_FIRST_USER` | `true` only while creating the first CMS user |

## Migrations

`RUN_MIGRATIONS=true` makes the container migrate before it starts: `medusa db:migrate --execute-safe-links --execute-safe-search` for the server, `payload migrate` for the CMS. Set it on exactly one server and one CMS per tenant, never on the worker, so two containers never migrate at once. A failed migration stops the container, so a broken release never serves traffic. A release that deletes or changes a module link needs `medusa db:migrate --execute-all-links` run once from the new server image.

## New tenant checklist

1. Create Postgres, Redis, and the four app resources with the environment above.
2. Create the `payload` role and schema with the SQL in [0014](adr/0014-payload-runs-inside-the-storefront.md), grant `CREATE ON DATABASE` for the first deploy, and revoke it after.
3. Deploy. Create the admin user with an invite, so no password lands in shell history: `./node_modules/.bin/medusa user -e <email> --invite` in the server container's terminal.
4. Create a publishable key in the admin and set `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`, then redeploy the storefront.
5. Set `PAYLOAD_ALLOW_FIRST_USER=true` on the CMS, create the first CMS user at the CMS host's `/admin`, then remove it.

## Docs site

The docs image builds the site in `apps/docs` and runs it with Next's standalone server. It has no secrets and no build args. The build downloads Medusa's published specs for the core API reference from GitHub and checks them against the hashes in `apps/docs/medusa-specs.lock.json`, so a build with no network access fails.

The **Send** buttons on API pages call a backend from the reader's browser. Never add the docs domain to a production backend's `STORE_CORS` or `ADMIN_CORS`.

## Known gaps
- The server's database role can run DDL. Migrations should move to a one-off release task with its own role.
- `pnpm deploy` on pnpm 8 resolves dependencies again instead of reading `pnpm-lock.yaml`, so transitive versions in an image can differ from the lockfile. pnpm 10 deploys from the lockfile.
