# 0014: Payload runs inside the storefront

Status: superseded by [0015](0015-payload-runs-as-its-own-app.md)
Date: 2026-10-22

## Context
- Payload is the planned CMS. `apps/cms` was reserved for it as a separate app.
- Payload 3 is a Next.js app: its admin and API are route handlers inside a Next.js App Router project. The storefront is already one (Next 16.3, which Payload 3.91 supports).
- The storefront is the main reader of CMS content. A separate app would need its own deploy, and the storefront would call it over HTTP.
- One tenant, one database (0009).

## Decision
- Payload lives in `apps/web`, in its own `(payload)` route group. The CMS admin is at `/admin` and its REST API at `/api` on the storefront host. The storefront moves to a `(storefront)` route group, because each group needs its own root layout.
- Payload uses the tenant's Postgres database, in its own `payload` schema. Medusa's tables stay in `public`. In production Payload connects as its own role that owns only that schema, so the storefront can't read Medusa's tables. The initial migration runs `CREATE SCHEMA IF NOT EXISTS`, and Postgres checks the CREATE privilege on the database before it evaluates `IF NOT EXISTS`. So the role gets that privilege for the first migration only:

  ```sql
  CREATE ROLE payload LOGIN PASSWORD '...';
  CREATE SCHEMA IF NOT EXISTS payload AUTHORIZATION payload;
  REVOKE CREATE ON SCHEMA public FROM PUBLIC; -- already the default on Postgres 15+
  ALTER ROLE <medusa_role> SET search_path = public;
  GRANT CREATE ON DATABASE <tenant_db> TO payload;
  -- run the first `pnpm cms:migrate`, then:
  REVOKE CREATE ON DATABASE <tenant_db> FROM payload;
  ```

  Left in place, that privilege would let leaked Payload credentials create a schema named after Medusa's role and shadow its tables through the default `"$user", public` search path. Pinning Medusa's `search_path` closes that too.
- Storefront pages read content through Payload's local API on the server, not over HTTP. GraphQL is off. The REST API keeps Payload's default access: only signed-in CMS users.
- CMS users are separate from Medusa admin users and customers. Nobody can create a CMS user without signing in, except while `PAYLOAD_ALLOW_FIRST_USER=true` is set for the first one.
- Cookie auth only accepts requests from the storefront origin (`serverURL` and `csrf` from `NEXT_PUBLIC_BASE_URL`, fixed when the app is built). Session cookies are `Secure` in production.
- Schema changes ship as Payload migrations in `apps/web/src/payload/migrations`. The release runs them with `pnpm cms:migrate`, alongside Medusa's migrations, per tenant (0009). They don't run on startup: Payload would run them on the first CMS request, with no lock between instances. Development uses Payload's schema push.
- `apps/web` is an ES module package (`"type": "module"`), as Payload requires. Its CommonJS config files are `.cjs`.
- `apps/cms` is removed.

Rejected:
- A separate `apps/cms` app: another deploy and an HTTP hop for every content read, with no isolation the schema doesn't already give.
- A separate database for Payload: breaks 0009 for no gain.

## Consequences
- Storefront and CMS deploy, scale, and fail together. A CMS outage is a storefront outage.
- The storefront and the `pnpm cms:migrate` release step need `PAYLOAD_DATABASE_URL`, `PAYLOAD_SECRET`, and `NEXT_PUBLIC_BASE_URL`. The build doesn't. In production Payload refuses to start with a secret under 32 characters, no database URL, or no `NEXT_PUBLIC_BASE_URL`.
- `/admin` and `/api` on the storefront host belong to Payload. The country-code middleware skips them.
- A new tenant gets its first CMS user by setting `PAYLOAD_ALLOW_FIRST_USER=true`, signing up at `/admin`, and unsetting it.
- Product and category sync between Medusa and Payload is still to be specified. It is a contract decision (`plugin-shortlist.md`).
- We know it works when `/admin` loads, a signed-in CMS user can publish a page, and anonymous calls to `/api/pages` and `/api/users/first-register` are refused.
