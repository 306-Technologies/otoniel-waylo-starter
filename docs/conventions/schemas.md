# Zod schemas

Applies to `plugins/*/src/schemas/**` and admin form schemas.

- Backend code imports `z` from `@medusajs/framework/zod` (Zod 4).
- One file per operation: `src/schemas/<feature>/<operation>.schema.ts`, exporting the schema and its `z.infer` type. Never define schemas in `route.ts` or `middlewares.ts`.
- Naming: `...Schema` for bodies, `...QuerySchema`, `...ParamsSchema`.
- Zod 4 syntax: `z.email()`, `z.url()`, `z.uuid()` (not `z.string().email()`), `.extend(other.shape)` (not `.merge()`), `z.strictObject()` / `z.looseObject()` (not `.strict()` / `.passthrough()`), `z.enum(MyEnum)` (not `z.nativeEnum()`), `z.record(z.string(), value)` (not `z.record(value)`).
- List query schemas use `createFindParams({ limit })` from `@medusajs/medusa/api/utils/validators`. It sets the default page size; `defaultLimit` in the middleware config is ignored when the schema has a default.
- When a schema mirrors a shared contract type, add `satisfies z.ZodType<Contract>`.
- Admin form schemas live in `src/admin/features/<feature>/schemas/`. Forms that validate with a framework Zod schema use `standardSchemaResolver`.
