# 0012: Medusa's official agent skills are not installed

Status: accepted
Date: 2026-10-20

## Context
Medusa publishes agent skills at [medusajs/medusa-agent-skills](https://github.com/medusajs/medusa-agent-skills). We reviewed `medusa-dev` (v1.0.15) and `medusa-cloud` (v1.2.1), repo commit `4b495d5`, 2026-10-15.

## Decision
We don't install them. We took the useful rules into `docs/conventions/` in our own words (that repo has no license).

- `medusa-dev` assumes a standalone Medusa app with code in `apps/api/src/modules`. It never covers local plugins, which is where all Waylo Commerce code lives, and it tells the agent its skills take priority over repo context.
- `medusa-cloud` pre-approves whole `mcloud` command groups (including project deletes, production redeploys, and variable changes) and allows exporting secrets to `.env`.

Where we deliberately differ from `medusa-dev`:

| Topic | `medusa-dev` | Ours | Why |
|---|---|---|---|
| Domain code | `apps/api/src/modules` | `plugins/<name>` | Reusable, isolated, versioned per plugin |
| Migrations | `npx medusa db:generate <module>` | `pnpm --filter <plugin> db:generate` | Theirs doesn't work for plugin modules |
| Schemas | Exported from `middlewares.ts` | `src/schemas/<feature>/<operation>.schema.ts` | One place per operation |
| Workflow files | `src/workflows/<name>.ts` + shared `steps/` | `src/workflows/<name>/index.ts` + its own `steps/` | Each workflow self-contained |
| Response fields | Spread `...req.queryConfig` | Fixed projection fields + `req.queryConfig.pagination` | Stable, spec'd response contract |

What we took: workflow composition constraints, Zod 4 syntax, `GET`/`POST`/`DELETE` only, `query.index()` for filtering across links, ownership checks in workflows, id-only event payloads, `numberOfExecutions` semantics, camelCase module names, no `.linkable()`, and the troubleshooting table.

## Consequences
- Re-check when Medusa bumps these plugins or a minor release changes conventions.
- Not reviewed yet: `ecommerce-storefront` (candidate source for storefront skills when `apps/web` is rebuilt).
