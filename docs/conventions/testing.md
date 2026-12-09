# Testing and troubleshooting

## Tests
- Unit (no database): `src/**/__tests__/*.unit.spec.ts`. Use these for route handlers (mock `req.scope` and `res`), projections, mappers, and job run functions. Each plugin has its own Jest config and `test:unit` script. `pnpm test` runs every package's unit tests.
- Module integration (real database): `plugins/<name>/src/modules/<module>/__tests__/*.spec.ts` with `moduleIntegrationTestRunner`. Run with `pnpm test:integration` after `pnpm db:up`. The runners read `DB_HOST`, `DB_PORT`, `DB_USERNAME`, and `DB_PASSWORD` (the Compose database is on port 5442).
- Integration (real database, `pnpm db:up`): `apps/api/integration-tests/http/*.spec.ts` with `medusaIntegrationTestRunner`. It boots the api with every registered plugin, so this is where a plugin's routes are tested end to end. Rebuild the plugin first.
- Test files may cast mocks (`as unknown as MedusaRequest`) where they hand a fake to real code. Production code may not.

## Troubleshooting
| Symptom | Cause |
|---|---|
| `req.validatedBody` or `req.validatedQuery` is undefined | No `validateAndTransformBody` / `validateAndTransformQuery` registered for that matcher and method in `src/api/middlewares.ts` |
| `req.queryConfig` is undefined | Same: `validateAndTransformQuery` missing |
| Error body is "An unknown error occurred" | Something threw a plain `Error`. Throw `MedusaError` or wrap the upstream error |
| Middleware doesn't run | Matcher or method doesn't match the route exactly (trailing slash, `[id]` vs `:id`), or the file isn't `src/api/middlewares.ts` |
| `auth_context` is undefined | Custom store route without `authenticate(...)` in its middleware |
| A test waiting on a subscriber times out, but passes alone | A running `pnpm dev:api` on the same Redis takes the events. Stop it, or run the tests with `REDIS_URL=` |
| Module not registered, or table missing | Plugin not in `apps/api/medusa-config.ts` `plugins`, not rebuilt, or migrations not generated and run |
