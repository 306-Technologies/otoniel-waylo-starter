# Specs

Contract first: specs are written and agreed before the code. A PR that changes an API, event or CMS content shape updates its spec in the same PR.

## Layout

```text
docs/specs/
├── openapi/
│   ├── store.yaml, admin.yaml     # Roots: info, tags, security schemes, and a $ref per path
│   ├── <plugin>/                  # One file per path, for example b2b-settings/admin-b2b-settings.yaml
│   ├── components/schemas/        # Shared schemas, one per file. The file name is the schema name
│   ├── components/responses/      # Shared error responses
│   └── redocly.yaml               # Lint rules
├── events/
│   └── <entity>.<action>.v<N>.json  # JSON Schema 2020-12, one file per event version
├── import/                  # The Waylo Commerce product template for import (ADR 0022)
├── content/                         # What the storefront reads from the CMS (Payload). See its README
└── mcp/                             # Tools of the MCP server at POST /mcp (ADR 0020). See its README
```

- OpenAPI 3.1. Every operation has an `operationId`, summary, description, tag, security, a 4xx response, and an example on every request and response body. `pnpm specs:lint` enforces this.
- Store operations that need a buyer permission declare it in `x-waylo-permission` (a `CompanyPermission`, `any` for any active employee, or `none`).
- Event schemas: `$id` is `urn:waylo-commerce:event:<entity>.<action>:v<N>`, `title` is the event name, with a description and at least one example that passes the schema. `scripts/check-event-schemas.mjs` enforces this. Payload conventions are in `docs/conventions/events.md`.
- Changes are additive. A removed or renamed field, or a new required field, needs a new version.

## Generated types

`pnpm specs:generate` bundles the specs into `openapi/dist/` (not committed) and generates TypeScript types into `packages/types/src/generated/` (committed). `@waylo-commerce/types` exports them as `StoreApi*` and `AdminApi*`, and derives shared types such as `B2BSettings` from them. CI runs `pnpm specs:check`, which fails if the specs don't lint or the committed types are out of date.

## Native routes

These specs cover the routes Waylo Commerce adds. Native routes (products, carts, checkout, orders) will come from Medusa's published OpenAPI for the pinned version, trimmed to the routes we use and bundled with ours.
