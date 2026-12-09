# Review checklist

What every branch is checked against before it ships, by a person or an agent. Security has its own list in `security.md`. In Claude Code the `reviewer` agent runs this list.

## Scope
- The branch contains only its own change. Unrelated files, stray reformatting, or another feature are findings.
- Uncommitted files are not part of the review.

## Backend (`plugins/*`, `apps/api`)
- Route > workflow > steps > module service. No `service.createX/updateX/deleteX` in routes. Business and ownership checks in steps.
- Inputs validated in `src/api/middlewares.ts`. Handlers read only `req.validated*` and `req.queryConfig`. Schemas follow `schemas.md`.
- Responses go through a projection with explicit fields. List routes use fixed fields plus `req.queryConfig.pagination`. Status codes, shapes, and `MedusaError` types follow `api-routes.md`.
- Workflow constructors follow the composition rules in `workflows.md`. Writing steps have compensation.
- Subscribers and jobs are thin and idempotent, with the failure mode chosen on purpose. Risky jobs are gated by env.
- Changed models have a new migration. No committed migration edited. Destructive migrations are flagged.
- No cross-plugin implementation imports. All `@medusajs/*` packages on one exact version.
- Logging follows `logging.md`.

## Contracts
- A new or changed route has its OpenAPI spec in `docs/specs/openapi/`. A new or changed event has its schema in `docs/specs/events/`. A new or changed CMS block or page field has its contract in `docs/specs/content/`. Spec and code agree.
- Changes are additive. A removed or renamed field without a new version is a Blocker.
- The same route and permission checks serve the storefront, admin, and Waylo AI. No client-specific variants.
- B2B rules are tenant settings with defaults, never per-tenant code branches.
- Access is declared (`access.md`): a new admin route or page has a named area in the access-control catalog, and a company-scoped store route checks a buyer permission. A feature without either is a Blocker.

## Storefront (`apps/web`)
- Medusa calls go through the data layer, not components. Prices are not divided by 100. New `NEXT_PUBLIC_*` variables are in `.env.template` and hold nothing secret.

## Everywhere
- Hard rules in root `AGENTS.md` and `typescript.md`: no `any`, casts, `@ts-ignore`, or non-null assertions. `import type` for types.
- Public repo: no secrets, internal URLs, client or merchant details, or Waylo AI internals in code, comments, commits, or docs. Merchant- and buyer-facing text says Waylo Commerce.
- New env variable names are in the right `.env.template`.
- Tests added or updated for new behavior (`testing.md`).
- Docs: a new plugin has a row in `docs/repo-map.md`. A plugin with domain rules, money, or an integration has an `AGENTS.md`. Hard-to-reverse decisions have an ADR.
- Lifecycle: "what happens at the end of this flow, and what if it fails halfway?" Missing failure, retry, or cleanup paths are findings.

## Severity
- **Blocker**: breaks a hard rule, a contract, data integrity, or a failing lint/type/test check.
- **Should fix**: wrong pattern or missing test that will cost time later.
- **Nit**: style or naming.
