# Plugin structure

Applies to every plugin under `plugins/`. The goal is predictable navigation and ownership, not the same empty folders in every plugin. If a plugin has a strong reason to diverge, keep the exception local and write it down in that plugin's `AGENTS.md`.

## Principles
1. Keep Medusa entry points in the folders Medusa expects.
2. Organize domain code by feature, then by responsibility.
3. Route and page entry points stay thin. They compose code from the domain layer.
4. Co-locate code used by one plugin. Move it to `packages/*` only when two or more workspace packages really share it.
5. Don't create optional folders until the plugin needs them.

## Layout

```text
plugins/<name>/
├── package.json
├── tsconfig.json
├── AGENTS.md                          # Only if it has domain rules, money, or an external integration (plus CLAUDE.md with @AGENTS.md)
└── src/
    ├── index.ts                       # Server entry point, small and explicit
    ├── admin/                         # Optional admin extension, see admin.md
    ├── api/
    │   ├── middlewares.ts             # Route registry only
    │   ├── middlewares/               # Custom middleware implementations
    │   ├── projections/<entity>.ts    # Field lists + response mappers
    │   ├── admin/                     # Mirrors /admin URL paths
    │   ├── store/                     # Mirrors /store URL paths
    │   └── webhooks/<provider>/       # Inbound webhooks
    ├── schemas/<feature>/             # One Zod schema file per operation + index.ts
    ├── modules/<module>/              # index.ts, service.ts, models/, migrations/
    ├── workflows/<workflow>/          # index.ts + steps/
    │   └── shared-steps/              # Only once a second workflow reuses a step
    ├── links/
    ├── subscribers/
    ├── jobs/
    ├── providers/                     # Payment, notification, auth, fulfillment providers
    └── types/query-entry-points.d.ts  # Query graph typing for this plugin's entities
```

Only `package.json`, `tsconfig.json`, `src/index.ts`, and the folders the plugin uses are required.

## Backend boundaries

Mutations flow one way: API route > workflow > steps > module service > model.

- `route.ts` handles HTTP input and output and starts workflows. No business logic, no `service.createX/updateX/deleteX`.
- Business rules and ownership checks ("does this buyer's company own this quote") run in workflow steps, not routes. Routes pass the actor id (`req.auth_context.actor_id`) in as input. Trust the `authenticate` middleware; don't re-check `auth_context` by hand.
- Module services own CRUD for their models and stay CRUD-only. Cross-module behavior belongs in workflows. Cross-module relations use `links/`.
- One responsibility per file in `links/`, `subscribers/`, and `jobs/`. No `helpers.ts` or `utils.ts`.

## Modules, links, events
- Module names registered with `Module(...)` are camelCase. Dashes cause runtime errors.
- Never add `.linkable()` to models. Medusa adds it.
- After adding or changing a link in `src/links/`, run `pnpm db:migrate`. Links create tables.
- Event payloads carry ids (see `events.md`). Subscribers fetch what they need with `query.graph`.
- A job's `config.numberOfExecutions` limits runs on the schedule. `numberOfExecutions: 1` with a midnight cron runs once at the next midnight, not at boot.

## Imports, naming, dependencies
- A plugin never imports implementation files from another plugin. Share contracts through a shared types package, or use module links.
- Barrels (`index.ts`) only at stable boundaries like `schemas/<feature>`.
- Files and folders kebab-case. Components, types, and schema values PascalCase. Functions camelCase, hooks start with `use`.
- Workflows and steps are verb-first: `create-quote`, `validate-quote-items`.
- Medusa packages are `devDependencies` plus `peerDependencies` in plugins. The api provides them at runtime.
