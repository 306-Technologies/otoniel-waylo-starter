# TypeScript

- No `any`, `Record<string, any>`, `as unknown as`, or untyped parameters. Define DTOs and interfaces.
- No `@ts-ignore` or `@ts-expect-error`. Fix the type.
- `import type { ... }` for type-only imports.
- Strict null checks. Use `?.` and `??`. No non-null assertions unless you're certain.
- Zod comes from `@medusajs/framework/zod` in plugins (Medusa 2.13+). Any direct `zod` dependency stays on the same version Medusa uses (4.2.0 on 2.21).
- Contracts shared between plugins, the storefront, and the admin go in a shared types package (to be created), never inside one plugin.
- Generated files are exempt and never hand-tidied: in `apps/cms`, Payload migrations, `payload-types.ts`, and everything in `src/app/(payload)`. ESLint ignores them.
