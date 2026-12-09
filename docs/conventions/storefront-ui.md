# Storefront UI

Tokens and theming for `apps/web`. Decision in [ADR 0016](../adr/0016-storefront-tokens-foundry.md). Admin extensions are different: see `admin.md`.

## Where things live
- `packages/ui/src/styles/tokens.css`: every token, the dark values, the `--brand` derivations and the presets. Plain CSS.
- `packages/ui/src/styles/globals.css`: Tailwind v4 entry. Maps tokens to `bg-*`, `text-*`, `border-*`, `rounded-*`, `font-sans`, `font-mono`, and defines `font-display`.
- `packages/ui/src/lib/themes.ts`: preset and mode names (the CMS select reads them), `parseBrandColour`, `parseTheme` and `brandForeground`.
- `apps/cms/src/payload/globals/theme.ts`: the merchant's choice of preset, brand colour and mode.

## Components (shadcn/ui)
- Shared UI lives in `packages/ui/src/components`: shadcn/ui-style components on Radix primitives, styled with the tokens. Import each by path: `@waylo-commerce/ui/components/button`, `.../input`, `.../select`, `.../dialog`, `.../sheet`, `.../alert-dialog`, `.../table`, `.../badge`, `.../checkbox`, `.../radio-group`, `.../label`, `.../text`, `.../heading`, `.../card`, `.../toaster`. Join classes with `cn` from `@waylo-commerce/ui/lib/utils`.
- Build a new control in the package, not in a screen. Use a primitive export (`DialogPrimitive`, `SelectPrimitive`) only when the layout can't be a variant.
- Icons are `lucide-react`, sized explicitly (`size={16}`, or `size={14}` inline with small text).
- No `@medusajs/ui`, `@medusajs/icons` or Headless UI in `apps/web`. They are for admin extensions only (`admin.md`).

## The storefront today (Tailwind v3)
`apps/web` still runs Tailwind v3; `packages/ui` is written for v4. Until the app moves to v4:
- `apps/web/tailwind.config.cjs` maps the same semantic class names, `font-display` and the component tokens onto the tokens, so code written now carries over to v4 unchanged. Colours accept opacity modifiers (`bg-foreground/50`). Rounded corners scale from `--radius`.
- Component tokens exist in both places (the config and the package's `globals.css`): `text-ui` (13px UI text), `text-2xs` (10px mono labels), and the shadows `shadow-outline`, `shadow-outline-active`, `shadow-outline-error`, `shadow-outline-focus`, `shadow-focus`, `shadow-ring`, `shadow-ring-focus`, `shadow-card`, `shadow-flyout`, `shadow-modal`. Add a new one to both, and to the `cn` merge config in `packages/ui/src/lib/utils.ts`, or `cn` drops it.
- `tailwind.config.cjs` scans `packages/ui/src/components`, so classes used only there are generated.
- The `neutral` and `gray` scales are shimmed onto the tokens in the config. Don't write new `neutral-*` or `gray-*` classes; replace them with semantic ones when you touch a screen. In dark mode a shimmed step next to `text-white` or `bg-white` loses contrast.

## Using tokens
- Only semantic classes: `bg-background`, `text-foreground`, `text-muted-foreground`, `bg-card`, `bg-muted`, `bg-primary text-primary-foreground`, `bg-accent text-accent-foreground`, `text-destructive`, `text-success`, `text-warning`, `border-border`. Never a raw colour (`bg-[#fff]`, `text-neutral-500`) for anything a theme should change.
- Brand-coloured text (links, tier prices) is `text-accent-foreground`, not `text-primary`. A light brand such as yellow is unreadable as text; the accent foreground is darkened for that.
- Headings use `font-display`. It carries the typeface, weight, tracking and case together; don't add `uppercase` or `font-bold` next to it.
- Size headings and labels with the type scale in `apps/web/src/styles/globals.css` (`heading-display`, `heading-section`, `heading-subsection`, `heading-card`, `lead`, `eyebrow`, `label-mono`), not per component. They set type only; spacing stays in the component. Add a level there rather than a one-off size.
- Use Tailwind's scales, not arbitrary values: `shadow-md` not `shadow-[0_10px_15px_...]`, `rounded-xl` not `rounded-[10px]`, `text-sm` not `text-[13px]`. Round a design value to the nearest step. A value the design repeats and no step fits gets a named token in `tailwind.config.cjs` (`ease-emphasized`, `leading-display`, `aspect-portrait`). Arbitrary values only for what no token can express: fluid `clamp()`/`cqw` sizes and `color-mix` with `currentColor`.
- Dark mode is the `dark` class on `<html>`. Use `dark:` only when no token can express the difference.

## Theme from the CMS
- Merchants pick a preset, an optional brand colour and light, dark or "follow the device" in the CMS under Globals > Storefront theme.
- The storefront reads the public `GET /api/globals/theme` from `CMS_URL` in the root route loader, cached for 10 seconds per server. The loader has `staleTime: Infinity`, so an open tab only picks up a change on a full reload, not on client-side navigation. No `CMS_URL`, or a CMS that doesn't answer within 1.5s, renders the default theme. The CMS is never on the critical path.
- The root `<html>` gets `data-theme` (non-default presets), the `dark` class, and an inline `--brand` plus `--primary-foreground` from `brandForeground`. "Follow the device" adds a small static script that sets `dark` before first paint.
- A new preset also needs a CMS migration: the select is a Postgres enum.

## Changing the theme
- Rebrand: set `--brand`. Don't set `--primary` to a brand colour; the five brand tokens derive from `--brand`.
- A preset is a `[data-theme="<name>"]` block plus its name in `THEME_PRESETS`. If it changes a neutral (background, muted, border), add a `.dark[data-theme="<name>"]` block too, or the light value wins in dark mode.
- New derived tokens go in the `:root, [data-theme]` block, not in `:root` alone, or `--brand` set on a nested theme won't reach them.
- Any value written into a `style` attribute from CMS input goes through `parseBrandColour` (or an equivalent validator) first.
- Check a colour change with real numbers, in light and dark: text pairs at 4.5:1 or better, focus rings at 3:1 against the background. Test a dark brand, a yellow one and a mid-lightness one (blue-500 `#3b82f6`, violet-500 `#8b5cf6`).
