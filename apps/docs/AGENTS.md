# apps/docs: docs site

Fumadocs (Next.js) site with the guides and the API reference. Root `AGENTS.md` rules apply.

## Commands

- `pnpm dev:docs` (root), on http://localhost:3001.
- `pnpm --filter @waylo-commerce/docs check-types | lint | build`
- Deployed on Coolify as the `waylo-commerce-docs` image (`docker/docs.Dockerfile`, Next standalone output). See [Docs site](../../docs/deployment.md#docs-site).

## How it is put together

- API pages are virtual. `lib/openapi.ts` reads `docs/specs/openapi/dist/{store,admin}.json`, which `pnpm specs:bundle` writes (the `dev` and `build` scripts run it first). No MDX is generated, so there is nothing to keep in sync. To change an endpoint page, change the spec.
- Store and admin are separate OpenAPI instances because both specs use the same tag names.
- The Core Store and Core Admin API sections are Medusa's own specs, downloaded by `scripts/fetch-medusa-specs.mjs` from Medusa's repo at the tag for the exact `@medusajs/medusa` version in `apps/api/package.json`, pruned of Loyalty-plugin and feature-flagged routes, and written to `.medusa/` (git-ignored). The first `dev` or `build` needs network access to GitHub. Medusa's spec can trail its release tag slightly. `medusa-specs.lock.json` pins their SHA-256, so the build fails after a Medusa upgrade until someone runs `node scripts/fetch-medusa-specs.mjs --update`, reviews the spec, and commits the new lock. Never commit the downloaded specs. The script swaps Medusa's server list for ours so the playground never points at Medusa's hosted API.
- Guides are MDX in `content/docs`. The sidebar order comes from the `meta.json` files. A new tag in a spec needs a folder `meta.json` under `content/docs/{store,admin}-api/<tag-slug>/` and an entry in that API's `meta.json`, or it shows up with a slug as its title.
- Endpoint URLs use the `operationId`. Renaming one breaks links, so treat it like an API change.

## Gotchas

- Needs React 19.2+ (Fumadocs peer). The storefront is on 19.0, so don't share React-based packages between them without checking.
- No proxy route on purpose: on a public site it would be an open relay. "Send" calls the backend from the browser, so the backend needs this site's origin in `STORE_CORS` or `ADMIN_CORS`. Development backends only; never tell users to add it in production.
- The `::highlight` CSS parse warning at build comes from fumadocs-ui and is harmless.
