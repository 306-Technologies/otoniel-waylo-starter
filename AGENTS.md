# Waylo Commerce

Open-source, B2B-native commerce platform on upstream Medusa v2. pnpm + Turborepo monorepo. This file is the shared context for every coding agent (Claude Code, Codex, Cursor, Copilot). `CLAUDE.md` files only point here.

## Layout
- `apps/api`: Medusa backend. Config and wiring only. Domain code lives in plugins.
- `apps/web`: TanStack Start storefront.
- `apps/cms`: Payload CMS, its own Next.js app ([ADR 0015](docs/adr/0015-payload-runs-as-its-own-app.md)).
- `plugins/*`: Waylo Commerce features as Medusa plugins, published as `@waylo-commerce/<name>`.
- `packages/*`: shared config (`eslint-config`, `typescript-config`). Import packages by name, never by source path.
- `docs/`: architecture, conventions, decisions, API and event specs. Read by people and agents alike.

## Commands (repo root)
- Setup: `pnpm waylo:setup` (asks for services or runs them in Docker, writes env files, migrates, creates the admin). Manual steps in `README.md`.
- Dev: `pnpm dev:api` (:9000, admin at /app), `pnpm dev:web` (:8000)
- Check: `pnpm lint`, `pnpm check-types`, `pnpm build`, `pnpm test`
- One package: `pnpm --filter <name> <script>`. Validate narrow first, then broad.

## Read before writing code
| When | Read |
|---|---|
| Any change | Nearest `AGENTS.md` (each app and some plugins have one) |
| Where things live | `docs/repo-map.md`, `docs/architecture.md` |
| Plugin layout, workflows, routes, schemas, events, logging, admin, types, tests | `docs/conventions/` (index in its `README.md`) |
| Creating or changing admin UI | `docs/conventions/admin.md` |
| Any new route, page, or feature | `docs/conventions/access.md` (staff areas and buyer permissions) |
| Why something is the way it is | `docs/adr/` |
| API, event or CMS content contract | `docs/specs/` (contract first, see below) |
| Repeatable tasks | `.agents/skills/<name>/SKILL.md` (new plugin, migration, API route, subscriber or job, admin feature, integration or webhook) |
| Reviewing a branch | `docs/conventions/review.md`, plus `security.md` for sensitive paths |

## Hard rules
- Upstream Medusa only. Never patch or fork core. Ship features as modules, plugins, workflows, workflow hooks, subscribers, API routes, or admin extensions.
- Native first: use Medusa built-ins (sales channels, customer groups, price lists, draft orders, promotions, inventory) before building anything.
- Contract first: an API route, event or CMS content shape is specified in `docs/specs/` before it is built. Changes are additive. Breaking changes need a new version.
- One tenant, one database. B2B rules are tenant settings with defaults, never per-tenant code branches.
- Every feature ships with access control. A new admin route or page gets a named area in `plugins/access-control/src/access/areas.ts` (its coverage test fails otherwise); a company-scoped store route checks a buyer permission. Follow `docs/conventions/access.md`.
- Public repo: no secrets, internal URLs, client or merchant details, or Waylo AI internals in code, comments, commit messages, or docs. Secrets go in `.env` (git-ignored). `.env.template` is the contract, so add every new variable there.
- Merchant- and buyer-facing text says Waylo Commerce, not Medusa.
- Custom admin routes must export `handle.breadcrumb(match)`; a separate `breadcrumb.tsx` file is not discovered. Detail routes show their parent list and a dynamic record name (for example, `Companies → Nike`). Follow `docs/conventions/admin.md`.
- Strict TypeScript: no `any`, no `@ts-ignore`, `import type` for type-only imports.
- Render UI dates with `formatDateAndTime` from `@waylo-commerce/utils`, not inline formatters. Accepts `Date`, ISO string, or epoch milliseconds; defaults to `Feb 21, 1999 at 2:00 pm` in the runtime's local timezone. Pass `false` as the second argument for time only (`2:00 pm`); invalid dates throw `RangeError`. Add the workspace dependency when using it in a new package.
- All `@medusajs/*` packages stay on the same exact version. Upgrade them together.
- Never edit a committed migration. Add a new one.
- pnpm only. Never add another lockfile or edit `pnpm-lock.yaml` by hand.
- `.pnpmfile.cjs` keeps a single `@medusajs/types` (two copies break plugin typing). Don't delete it or install with `--ignore-pnpmfile`.

## Git and PRs
- Branch per change. Nothing pushed straight to `main`.
- Small PRs, around 400 changed lines max. `git diff main...HEAD --stat` shows only your change.
- Pre-commit hooks (lefthook) and CI enforce the guardrails. Don't bypass them with `--no-verify`.
- Don't commit or push unless asked.

## Review before a PR
- When branch work is done, review it against `docs/conventions/review.md`. If it touches webhooks, auth, permissions, payments, providers, env templates, `medusa-config.ts`, or guardrails, also run `docs/conventions/security.md`. Fix Blockers and Critical/High findings, then review again.
- Put the review's handoff summary in the PR description.
- In Claude Code this is automatic: the `reviewer` and `security-auditor` agents (`.claude/agents/`) run the lists, and a hook blocks Claude's `git push` and `gh pr create` until the current commit passes. Don't work around it; run the agents.
- Before building against a third-party API, find out which calls, fields, and payloads you need first (`integration-researcher` agent in Claude Code). Treat its *(verify)* items as open questions.
- `medusa-docs` MCP (`.mcp.json`): check it before using a Medusa API, workflow, or config option you aren't sure of. Medusa changes between minor versions.

## Keeping AI context useful
- Write only what the code can't tell you: gotchas, business rules, "never X because Y".
- Root `AGENTS.md` under ~100 lines. Scoped `AGENTS.md` files 15 to 40 lines. Stale context is worse than none.
- One source of truth. Link, don't copy.
- If an agent gets something wrong twice, add a line to the right file. Delete rules that stopped mattering.
- Mark anything inferred and not yet confirmed with *(verify)*.
- Every folder with an `AGENTS.md` also has a `CLAUDE.md` containing only `@AGENTS.md`.
- Personal notes go in `AGENTS.local.md` or `CLAUDE.local.md` (git-ignored).
