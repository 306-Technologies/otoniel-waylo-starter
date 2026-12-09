# Admin extensions

Applies to `plugins/*/src/admin/**`.

```text
src/admin/
├── lib/sdk.ts                 # Session-auth SDK
├── routes/<name>/page.tsx     # Thin route entry point
├── widgets/<name>.tsx         # Thin widget entry point
├── features/<feature>/        # api.ts, query-keys.ts, queries.ts, mutations.ts, types.ts, schemas/, components/
└── components/                # Shared by 2+ features
```

- The admin UI calls admin API routes. Build and spec the route first (see `api-routes.md`).
- Data layer per feature: `api.ts` (typed `sdk.client.fetch`, never raw `fetch`), `query-keys.ts` (key factory), `queries.ts`, `mutations.ts` (invalidate every affected key).
- Use `@medusajs/ui` and `@medusajs/icons` only. No custom CSS or hex colors, so it matches the dashboard in light and dark mode.
- Tailwind classes only work if the dashboard itself uses them: plugin admin code isn't scanned, so a class only a plugin uses (often an arbitrary one like `grid-cols-[1fr_auto]`) is silently dropped. Check a class against `@medusajs/dashboard/dist/app.css`.
- Pages render through `LayoutComposer` from `@medusajs/dashboard/components` (Medusa 2.16+), like Medusa's own pages: `core:single-column` for lists, `core:two-column` for details, with `data` set to the record so widgets get it. Wrap each section in `LayoutComposer.Entry` with a stable `id` (`<Entity><Name>Section`), because merchants' saved arrangements are keyed by it. Merchants reorder, hide, and move sections from "Customize page"; Medusa stores that per user (plus a store default) in its Settings module, so we build nothing for it.
- Add breadcrumbs through each route's exported `handle.breadcrumb(match)`; the dashboard doesn't discover a separate `breadcrumb.tsx` file. Detail routes must show the parent list and a dynamic record name (for example, `Companies → Nike`), using route loader data for dynamic labels.
- `widgetsZonePrefix` follows Medusa's naming (`<entity>.list`, `<entity>.details`, which adds `<entity>.details.side`). Register every zone a plugin exposes in its root `index.d.ts` (`declare module "@medusajs/admin-shared"` augmenting `InjectionZoneRegistry`, shipped as the package's `types` entry), so other plugins' widgets type-check against it. No `.before`/`.after` zones.
- Prefer the dashboard's shared components (`SectionRow`, `ActionMenu`, `NoRecords`) over hand-rolled ones, so screens match native ones. `@medusajs/dashboard` is a dev and peer dependency at the same exact version as the other `@medusajs/*` packages.
- List pages use `ConfigurableDataTable` from `@waylo-commerce/admin-ui` with a table adapter and a `GET /admin/views/<entity>/columns` route (example: the companies list in `plugins/company`). Its "Toggle columns" menu is searchable; keep it, and never swap in `DataTable.ColumnVisibilityMenu` from `@medusajs/ui`, which has no search. Column ids must equal the columns route's `field`s; give dotted accessors (`company.name`) an explicit `id`, because TanStack turns `a.b` into `a_b` and saved views lose the column.
- When the dashboard has no shared component for it, use `@waylo-commerce/admin-ui` (`PageHeader`, `Field`) before writing one in a plugin. Add a component there only if `@medusajs/dashboard/components`, `/hooks` and `/lib` don't export it.
- Detail-page section actions go in an `ActionMenu`, even when there is only one action.
- Forms opened from pages, sections, or widgets use URL-driven overlays, not local `open` state: register an `@` child route (for example `companies/@create/page.tsx`), render `RouteFocusModal` or `RouteDrawer` from `@medusajs/dashboard/components`, and keep the owning page's outlet enabled. Open with `Link` or `ActionMenu.to`; close to the owning page (explicit `prev` for multi-segment paths), and use `useRouteModal().handleSuccess()` after saving. For widgets on upstream pages, verify child-route mounting is supported rather than assuming the widget registers a route.
- Route modal form actions belong in `RouteFocusModal.Footer` or `RouteDrawer.Footer`, never the header. Group Cancel and the primary action (Save/Create) together at the right end with a small gap; keep the footer outside the scrolling body. The header retains the native close control.
- Keep `@tanstack/react-query` on the same version as the Medusa dashboard (`apps/api/package.json`).
- Merchant-facing text says Waylo Commerce, not Medusa.

## Copy and placement
Write like Medusa's own pages (Collections: "Organize products into collections."). Say what the screen is for, not how it works.
- Page and section descriptions: one short sentence, ending in a period, or none. No mechanics, limits, retention or permission notes there.
- Empty states use `NoRecords` with Medusa's wording: title "No <records>", message "There are no <records> to display." Add a short action only when there is a next step.
- Field hints only when the field is unclear without one: a short fragment in `Text size="small"` subtle or `Hint`. Labels are short nouns.
- Errors: "Couldn't load <records>." Loading: "Loading…" or a skeleton. Toasts: "<Record> saved", "<Record> deleted".
- Confirm prompts: title "Are you sure?" or the action as a question, and one sentence on what can't be undone. Keep consequences that change what the merchant decides (data deleted, access granted); drop the rest.
- Date and time inputs use `DatePicker` from `@medusajs/ui`, never a native `type="date"` input.
- A feature lives on its own page. Don't add banners or promotional widgets to core pages (products, orders, customers) to point at it; the sidebar entry is the way in. Widgets on core pages show or edit that record's data only.

## Shipping admin screens from a plugin
- The plugin's `package.json` must export `./admin` (`.medusa/server/src/admin/index.mjs` and `.js`). Without it Medusa doesn't load the plugin's admin extensions at all.
- Medusa loads them by package name from the project root, so the project hoists `@waylo-commerce/*` (`public-hoist-pattern[]=@waylo-commerce/*` in `.npmrc`).
- Libraries admin screens import that the dashboard doesn't pre-bundle go in `ADMIN_PREBUNDLED_DEPS` in `packages/preset`. Otherwise Vite discovers them on first load in development and loads a second React.
- Vite pre-bundles `@waylo-commerce/admin-ui` once and doesn't notice its `dist` changing, so the admin keeps the old components after a rebuild and a restart. After changing `packages/admin-ui`, rebuild it, delete `apps/api/node_modules/.vite/deps`, restart `pnpm dev:api`, and hard-reload. If the admin then fails with "Outdated Optimize Dep", open it on `127.0.0.1` instead of `localhost`.
- `admin.vite` returns overrides only: Medusa merges them into its base config. Returning the base config duplicates plugins and breaks React Refresh.
- Admin code has its own `tsconfig`; the plugin's `check-types` runs it too.
