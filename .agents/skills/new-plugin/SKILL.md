---
name: new-plugin
description: Create a new Medusa plugin in this monorepo and register it with the API. Use when someone wants a new plugin, module, or domain area under plugins/.
disable-model-invocation: true
---

# Create a new plugin

This creates a package and edits shared config. First confirm a plugin is warranted: a new domain area with its own models, workflows, or routes. Small additions belong in an existing plugin.

1. **Scaffold:** `npx create-medusa-app@<medusa version> <name> --plugin --directory-path plugins --use-pnpm`, using the exact `@medusajs/*` version from `apps/api/package.json`. Remove any lockfile or `node_modules` it creates inside the plugin.
2. **Name it** `@waylo-commerce/<name>` in its `package.json`. Keep Medusa packages on the same exact version as `apps/api`. Keep the `build`, `dev`, and `db:generate` scripts and the `exports` map.
3. **Register it in the API:**
   - Add `"@waylo-commerce/<name>": "workspace:*"` to `apps/api/package.json` dependencies.
   - Add `{ resolve: "@waylo-commerce/<name>", options: {} }` to `plugins` in `apps/api/medusa-config.ts`.
   - Make sure it builds before the API runs. Add it to the API's plugin build script (create a `build:workspace-plugins` script with `predev`, `prebuild`, and `prestart` hooks if it doesn't exist yet).
   - Run `pnpm install`.
4. **Boundaries:** a plugin never imports implementation files from another plugin. Share contracts through a shared types package, or use module links.
5. **Access:** every admin route and page the plugin adds needs a named area in `plugins/access-control/src/access/areas.ts`, and company-scoped store routes need a buyer permission (`docs/conventions/access.md`).
6. **Contracts first:** add its routes to `docs/specs/openapi/` and its events to `docs/specs/events/` before building them.
7. **Models:** if it has data models, follow the `plugin-migration` skill.
8. **Docs:** add a row to `docs/repo-map.md`. Write `plugins/<name>/AGENTS.md` (15 to 30 lines) plus a `CLAUDE.md` containing `@AGENTS.md`, but only if it has real domain rules, money handling, or an external integration. Mark guesses *(verify)*.

## Before you call it done
- `pnpm --filter @waylo-commerce/<name> build`, then `pnpm dev:api` boots cleanly, then `pnpm check-types` and `pnpm lint`.
- No cross-plugin implementation imports.
- Access declared: `pnpm --filter @waylo-commerce/access-control test:unit` passes.
- No secrets, client names, or internal URLs in the plugin.

## Handoff summary (paste into the PR)
What the plugin owns / routes and events added (with spec links) / models and migrations / config and env vars added to `.env.template` / what was not tested.
