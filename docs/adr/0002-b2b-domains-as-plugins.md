# 0002: B2B domains ship as plugins, not app code

Status: proposed
Date: 2026-10-19

## Context
- The Medusa B2B Starter puts its `company`, `quote`, and `approval` modules, 8 link files, all workflows and hooks, routes, and admin screens in the backend app (`apps/backend/src`). Its `approval` code imports the `company` module directly, and company workflows create approval settings, so the domains are tangled.
- Waylo Commerce ships features as published `@waylo-commerce/*` plugins so merchants and agencies can install, upgrade, and replace them independently. `apps/api` is wiring only.
- A Medusa 2.21 plugin can contain modules, workflows, API routes, subscribers, jobs, links, and admin extensions, all loaded from `<package>/.medusa/server/src`.
- See `docs/b2b-starter-review.md`.

## Decision
- Port the starter's domains into separate plugins:
  - `company`: companies, employees, buyer roles, membership guard, signup and invites, spending limits.
  - `approval`: approval policies, requests, the cart lock.
  - `quote`: quotes and messages over native draft orders and order edits.
  - `quick-order`: validated bulk add, SKU entry, CSV upload, reorder.
- Each plugin owns its module, models, migrations, workflows, routes, subscribers, jobs, and admin UI.
- Dependencies point one way: `approval`, `quote`, and `quick-order` depend on `company`; `company` depends on nothing but `types` and settings. Approval settings no longer live on the company: `approval` reads its own policy, keyed by company ID.
- A plugin uses another only through its package exports: its module definition (for links), exported workflows and steps, and shared types from `packages/types`. Never its source files.
- Links between a plugin's module and a core module live in the plugin. Links between two plugins' modules live in the dependent plugin.
- Code copied from the starter keeps its MIT notice (see the review's "How we port code"), is retyped without `any`, and comes with tests.

Rejected:
- Fork the starter as our app: puts domain code in `apps/api` and ties upgrades to the starter's release cadence.
- One `b2b` plugin for everything: simpler to start, but merchants couldn't take quotes without approvals, and every change would release everything.
- Depend on the starter as a package: it isn't published as one.

## Consequences
- More packages to build, version, and release. The release workflow must handle plugin dependency order.
- `apps/api` stays wiring only, which keeps tenant deployments identical.
- Admin screens are ported per plugin, not as one shared admin bundle. Shared admin components, if any, go in a package.
- Risk: plugin load order matters for links across plugins. The API's plugin list is ordered by dependency, and a boot test checks it.
- We know it works when each plugin builds alone, `pnpm dev:api` boots with any subset that respects dependencies, and no plugin imports another's `src/`.
