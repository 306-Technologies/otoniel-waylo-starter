# 0015: Payload runs as its own app

Status: proposed; content reading and REST access superseded by [0017](0017-storefront-pages-from-payload-blocks.md)
Date: 2026-11-10
Supersedes: the placement part of [0014](0014-payload-runs-inside-the-storefront.md)

## Context
- The storefront moves from Next.js to TanStack Start.
- Payload 3 is a Next.js app: `@payloadcms/next` serves its admin and REST API as App Router route handlers and needs `next` as a peer. It can't run inside a TanStack Start app.
- No storefront page reads CMS content yet.

## Decision
- Payload moves to `apps/cms` (`@waylo-commerce/cms`), a Next.js app with nothing else in it. It deploys as its own image and Coolify app, on its own host. The admin is at `/admin` and the REST API at `/api` on that host.
- `PAYLOAD_SERVER_URL` is the CMS's public URL. Payload's `serverURL` and `csrf` come from it, so cookie auth only accepts requests from the CMS origin. In production Payload refuses to start without it.
- Everything else in 0014 stands: the `payload` schema and role in the tenant database, migrations in `apps/cms/src/payload/migrations` run by `pnpm cms:migrate` and never on startup, GraphQL off, REST for signed-in CMS users only, separate CMS users, and `PAYLOAD_ALLOW_FIRST_USER` for the first one.
- When the storefront starts reading content, it uses Payload's local API (the `payload` package and the shared config, no `next`), or the REST API with a CMS API key. That choice is made with the content contract.

Rejected:
- Keeping Payload in `apps/web` on Next.js next to TanStack Start: two frameworks in one package, and `next` stays in the storefront.
- Serving the CMS under `/admin` on the storefront host with path routing: the CMS also needs `/api` and `/_next`, which ties the proxy setup to Next's internals.

## Consequences
- One more image and Coolify app per tenant (`waylo-commerce-cms`, `COOLIFY_CMS_UUID`), and one more domain.
- The CMS can deploy, scale, and fail without the storefront.
- CMS users sign in at the CMS host's `/admin`, not the storefront's.
- We know it works when the CMS host's `/admin` loads, a signed-in CMS user can publish a page, and anonymous calls to `/api/pages` and `/api/users/first-register` are refused.
