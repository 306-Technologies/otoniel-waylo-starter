# API routes

Applies to `plugins/*/src/api/**` and `apps/api/src/api/**`.

- Spec first. Add or update the OpenAPI spec in `docs/specs/openapi/` before writing the route. Every operation has an operation ID, a description, and an example.
- Routes validate input with Zod schemas (see `schemas.md`) and delegate to a workflow. No business logic in the route handler.
- The storefront, admin, and Waylo AI all use the same routes. Don't add client-specific variants.
- The same permission checks apply to every action, whichever client calls it.
- Changes are additive. Removing or renaming a field needs a new version.
- Store routes require a publishable API key. Never expose admin data through store routes.

## Validation and middleware
- `src/api/middlewares.ts` only registers routes: matcher, method, auth, body/query/param validation, field allowlists, uploads. No logic, no types. Custom middleware lives in `src/api/middlewares/<name>.ts`.
- Validate every input before the handler runs (`validateAndTransformBody`, `validateAndTransformQuery`).
- Handlers read `req.validatedBody`, `req.validatedQuery`, `req.queryConfig`, and normalized `req.params` only. Never `req.body` or `req.query`. No mutations in route files.
- Type requests with the schema's inferred type (`MedusaRequest<Body>`, `AuthenticatedMedusaRequest<Body>`) and responses with `MedusaResponse<Contract>`.

## Reading data
- Read with `query.graph` and explicit field lists. Never `*` or `relation.*` on a response path.
- Field lists and response mappers live together in `src/api/projections/<entity>.ts`. The mapper's return type is the response contract, so the compiler proves the shape. Mappers never invent values for missing fields.
- List routes register `validateAndTransformQuery(ListXQuerySchema, { defaults: xFields, allowed: xFields, isList: true })` and query with `fields: xFields, pagination: req.queryConfig.pagination`. Paging and `?order=` come from the client; the field list does not, so `?fields=` can't change the response shape. Never set `fields` and also spread `...req.queryConfig`.
- If a route really needs client-selected fields, spread `...req.queryConfig` instead, make the mapper and response type handle partial rows, and say why in the plugin's `AGENTS.md`.
- `query.graph` can't filter by a linked module's fields (`filters: { "company.name": ... }` on customers doesn't work). Use `query.index()` (needs the Index Module) or query from the other side of the link. Never load linked rows and filter them in JavaScript. Same-module relations (product > variants) are fine.
- Paginated reads inside one module service: `listAndCount`.
- Prices are major units (49.99 is `49.99`). Never multiply or divide by 100.

## Responses
| Status | When |
|---|---|
| `200` | Reads, updates, upserts, actions |
| `201` | Creates |
| `204` | Only when there is no body |

- Always `res.status(n).json(...)`.
- Single resource `{ thing }`. List `{ things, count, limit, offset }`. Delete `{ id, object, deleted: true }`.
- A missing resource addressed in the path is `404`. A singleton sub-resource that may not exist yet is `200` with `null`.

## Errors
Throw `MedusaError` and let Medusa format the body. Never hand-write `{ message }`.

| `MedusaError.Types` | Status | Use for |
|---|---|---|
| `INVALID_DATA`, `NOT_ALLOWED` | 400 | Bad input, rule violations |
| `UNAUTHORIZED` | 401 | Missing or invalid auth |
| `FORBIDDEN` | 403 | Authenticated but not allowed |
| `NOT_FOUND` | 404 | Missing resource, or one the caller may not see |
| `DUPLICATE_ERROR` | 422 | Unique conflicts |
| `UNEXPECTED_STATE` | 500 | Upstream or infrastructure failure |

- Medusa replaces any non-`MedusaError` with "An unknown error occurred". Wrap upstream errors.
- Keep the category. Don't turn every failure into `INVALID_DATA`.

## Naming
- Methods: `GET`, `POST`, `DELETE` only. Updates are `POST /resource/:id`, never `PUT` or `PATCH`.
- Lowercase kebab-case, plural collections, no CRUD verbs (`/get-quotes` is wrong). Filters and pagination go in the query string.
- Action endpoints are fine for real business operations: `/store/quotes/:id/accept`.
- When renaming, keep the old path as a one-line re-export with the same middleware until clients have moved.
