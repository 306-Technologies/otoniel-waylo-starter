# apps/api: Medusa backend

Config and wiring only. Domain code (modules, workflows, routes, admin UI) goes in `plugins/*`. Only app-wide wiring belongs in `src/`. Root `AGENTS.md` rules apply.

## Commands
- `pnpm dev:api` (root). Admin at http://localhost:9000/app.
- `pnpm db:migrate` (root) runs migrations and migration scripts.
- Create an admin user: `pnpm --filter @waylo-commerce/api exec medusa user -e <email> -p <password>`
- Tests: `test:unit`, `test:integration:http`, `test:integration:modules` (need Postgres).

## Registering a plugin
Follow `.agents/skills/new-plugin/SKILL.md`. In short: add it to `package.json` (`workspace:*`), add it to `plugins` in `medusa-config.ts`, and make sure it builds before `dev`, `build`, and `start`.

## Gotchas
- Local Postgres is on port 5442 and Redis on 6389 (Docker Compose), not the defaults.
- `src/migration-scripts/initial-data-seed.ts` runs once on the first `db:migrate`. It seeds the starter's Europe region (dk, fr, de, it, es, se, gb). A US-first seed is still to come *(verify)*.
- `medusa-config.ts` throws in production if `JWT_SECRET` or `COOKIE_SECRET` is missing, shorter than 32 characters, or the two are equal.
- Medusa imports every file under `src/search/` at boot, tests included, so keep only index definitions and their helpers there. Search tests go in `src/__tests__/search/`.
- `src/scripts/seed-demo-products.ts` is starter demo data only (`pnpm seed`).
- Plugins are consumed from their built `.medusa/server` output. After changing one outside `pnpm dev`, rebuild it before running tests or `start`.
- `EADDRINUSE :::9000` on `medusa develop` means an old server is still running and answering with old code. Stop it by port (`lsof -tiTCP:9000 -sTCP:LISTEN | xargs kill`), not `pkill -f "medusa develop"`, which doesn't match the process.
- Integration tests and a running `pnpm dev:api` share Redis queues when `REDIS_URL` is set, so the dev server can consume a test's events. Run them with `REDIS_URL=` (as CI does).
- `packages/preset` is consumed from `dist`. After changing `CORE_PLUGINS`, rebuild it and restart `pnpm dev:api`; a running server never loads a new plugin, so its admin screens appear but every route 404s. Check routes while signed in: without a session `/admin/*` answers 401 before routing.
