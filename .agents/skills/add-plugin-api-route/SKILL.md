---
name: add-plugin-api-route
description: Add or change a custom Medusa API route in a plugin (store or admin) following the repo's route standard. Use when someone asks for a new endpoint, a new route, or to change a route's request or response shape.
---

# Add a plugin API route

Rules: `docs/conventions/api-routes.md`, `schemas.md`, `workflows.md`. If the plugin handles money or an integration, read its `AGENTS.md` first.

## Order of work
1. **Spec.** Add or update the operation in `docs/specs/openapi/` first: operation ID, description, request, response, example. Changes are additive; a removed or renamed field needs a new version.
2. **Schema.** One file per operation in `src/schemas/<feature>/<operation>.schema.ts`, `z` from `@medusajs/framework/zod`. Export the schema and its `z.infer` type, re-export from the folder's `index.ts`. List routes use `createFindParams({ limit })`.
3. **Workflow (if the route mutates).** `src/workflows/<name>/index.ts` with steps in `steps/`. Writing steps have compensation. Ownership and B2B rules (role, approval, spending limit) are checked in a step, not the route.
4. **Projection.** `src/api/projections/<entity>.ts` holds the explicit field list, the response type, and the mapper (`toQuote`). Keep public, buyer, and admin shapes separate.
5. **Route** `src/api/<store|admin>/<kebab-plural>/route.ts`:
   ```ts
   export const POST = async (
     req: AuthenticatedMedusaRequest<CreateQuoteInput>,
     res: MedusaResponse<{ quote: QuoteResponse }>,
   ) => {
     const { result } = await createQuoteWorkflow(req.scope).run({
       input: { customer_id: req.auth_context.actor_id, ...req.validatedBody },
     })
     res.status(201).json({ quote: toQuote(result) })
   }
   ```
   Read only validated input. Reads use `query.graph` with the projection's fields; list routes add `pagination: req.queryConfig.pagination`.
6. **Middleware.** Register in `src/api/middlewares.ts` (registry only):
   ```ts
   { matcher: "/store/quotes", method: ["POST"],
     middlewares: [authenticate("customer", ["session", "bearer"]), validateAndTransformBody(CreateQuoteSchema)] }
   ```
   `/admin/*` is authenticated by Medusa. Custom store routes that need a buyer add `authenticate`.
7. **Access** (`docs/conventions/access.md`). Admin route: add its prefix to an area in `plugins/access-control/src/access/areas.ts` (the access-control coverage test fails otherwise). Company-scoped store route: check a `CompanyPermission` in middleware and declare it in `x-waylo-permission`. List routes register `validateAndTransformQuery(ListSchema, { defaults: fields, allowed: fields, isList: true })`.
8. **Consumers.** Search the storefront and admin for callers of any route you changed and update them to the projection's response type instead of redeclaring it.
9. **Test.** Unit test the handler with a mocked container (happy path and not-found). Integration test in `apps/api/integration-tests/http/<feature>.spec.ts` for auth and validation failures, after rebuilding the plugin. See `docs/conventions/testing.md`.

## Before you call it done
- Spec and code agree.
- No type escapes in your change:
  `git diff --name-only --diff-filter=d main...HEAD -- '*.ts' '*.tsx' ':!**/__tests__/**' | xargs grep -nE ': any\b|<any>|as any|as never|as unknown as|@ts-(ignore|expect-error)'`
  If an upstream type is wrong, fix it at the source, never cast at the call site.
- The same response shape isn't defined twice.
- Access declared: `pnpm --filter @waylo-commerce/access-control test:unit` passes.
- `pnpm --filter @waylo-commerce/<plugin> build`, `pnpm check-types`, and the route tests pass. Hit the route on `pnpm dev:api`.

## Handoff summary (paste into the PR)
Route(s) with method and path / spec link / schema and projection files / workflow and its compensation / consumers updated / what was not tested.
