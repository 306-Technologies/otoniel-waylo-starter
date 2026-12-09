---
name: add-admin-feature
description: Add a Medusa Admin page, widget, table, or form to a plugin. Use when someone wants a new admin screen, a widget on an existing admin page (order, product, customer, company), a list or detail view for plugin data, or an admin create/edit form.
---

# Add an admin feature

Rules and layout: `docs/conventions/admin.md`. The admin UI calls admin API routes, so build and spec the route first (`add-plugin-api-route`).

## Steps
1. **Data layer first** in `src/admin/features/<feature>/`.
   - `api.ts`: a plain object of typed calls using `sdk.client.fetch<Response>("/admin/...")`. Never raw `fetch`. The SDK lives in `src/admin/lib/sdk.ts` with session auth.
   - `query-keys.ts`: a key factory (`all`, `list(query)`, `detail(id)`).
   - `queries.ts`: `useQuery` hooks. Lists use `placeholderData: keepPreviousData`.
   - `mutations.ts`: `useMutation` hooks that invalidate every affected list and detail key.
   - Response types come from the plugin's projection. Never `any`.
2. **Route page** `src/admin/routes/<name>/page.tsx`. Thin: compose the feature's table and header. Export `config = defineRouteConfig({ label, icon })`. Wrap content in `Container` from `@medusajs/ui`.
   - Add the page path to its area's `pages` in `plugins/access-control/src/access/areas.ts` (`docs/conventions/access.md`), next to the area of the routes it calls.
   - Export `handle.breadcrumb(match)` for custom-route breadcrumbs; a separate `breadcrumb.tsx` file is not discovered. Detail routes show their parent list and dynamic record name (for example, `Companies → Nike`), using loader data for the dynamic label.
3. **Widget** `src/admin/widgets/<name>.tsx`. `defineWidgetConfig({ zone: "order.details.after" })` (or the zone you need), component typed with `DetailWidgetProps<AdminOrder>`. Logic goes in the feature.
4. **Tables.** Columns, filters, and status labels live in the feature (`tables/<x>-columns.tsx`), not inline in `page.tsx`.
5. **Forms.** `react-hook-form` with `FormProvider` and `Controller`. Schema in `features/<feature>/schemas/`; framework Zod schemas use `standardSchemaResolver`. Follow the URL-driven overlay rule in `docs/conventions/admin.md`; use `RouteFocusModal` for full-screen forms and `RouteDrawer` for drawer forms. The submit handler only calls the mutation and handles its result.

## Design consistency
- `@medusajs/ui` and `@medusajs/icons` only. No custom CSS or hex colors.
- Copy header, empty, loading, and error states from the nearest existing screen. Don't invent a layout.
- Follow the route modal footer-action rule in `docs/conventions/admin.md` even if the screen being copied puts actions in its header.
- Destructive or money actions (approve a quote, issue credit) need a confirmation dialog showing what will change.
- Merchant-facing text says Waylo Commerce, not Medusa.

## Before you call it done
- No new `any`, casts, or `@ts-ignore`.
- The page and its routes have a named access area: `pnpm --filter @waylo-commerce/access-control test:unit` passes. Check the screen as a Viewer as well as a Super Admin.
- `pnpm --filter @waylo-commerce/<plugin> build` and `pnpm check-types` pass. Run `pnpm dev:api`, open the admin, and exercise loading, empty, error, and success states, plus dark mode.
- Every mutation refreshes the screen without a manual reload.

## Handoff summary (paste into the PR)
Screens or widgets added and the routes they call / the screen each was modelled on / states checked / what was not tested.
