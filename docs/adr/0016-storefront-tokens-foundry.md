# 0016: Storefront design tokens, Foundry default, one brand colour

Status: accepted
Date: 2026-11-11

## Context
- The storefront still styles through `@medusajs/ui` and its `ui-fg-*` / `ui-bg-*` classes. Its look is Medusa's, there are no editable tokens, and every adopter rebrands by editing components.
- Waylo Commerce is open source. Merchants will not share one brand, so the design must survive any brand colour, including light ones like yellow.
- Four design directions were compared in Figma (Clarity, Atelier, Foundry, Orchard). Foundry was chosen: neutral greys, a near-black band, condensed uppercase headings, 4px corners, compact density. Its brand colour touches only five tokens.

## Decision
- `packages/ui` (`@waylo-commerce/ui`) owns the storefront's tokens and, later, its shadcn/ui components. Source is exported as-is; the app compiles it.
- Tokens use shadcn/ui's semantic names (`--background`, `--primary`, `--muted`, `--accent`, `--border`, `--ring`, `--radius`, with `-foreground` pairs). Plain CSS in `tokens.css`; `globals.css` maps them onto Tailwind v4.
- Foundry is the `default` preset.
- One input, `--brand`, drives `--primary`, `--primary-foreground`, `--accent`, `--accent-foreground` and `--ring` through CSS relative colour syntax (`oklch(from var(--brand) ...)`). Text on the brand is black or white, switching at OKLCH lightness 0.6. Any derived token can still be set directly.
- Added beyond shadcn's set: `--brand`, `--typeface-body`, `--typeface-display`, `--typeface-mono`, `--display-case`, `--display-weight`, `--display-tracking`. Headings use the `font-display` utility, so a theme can switch off uppercase or the condensed face.
- A preset is a `[data-theme="<name>"]` block registered in `lib/themes.ts`. The shipped presets only change `--brand`.
- A merchant's own brand colour will come from the CMS theme global and be written to `--brand` on `<html>` after `parseBrandColour` validates it.

## Consequences
- Rebranding is one hex value. Fonts, case and radius are token changes, never component changes.
- Derived colours need relative colour syntax with channel math (roughly Chrome 122, Safari 18, Firefox 128 *(verify)*). Other browsers get brand-neutral fallbacks from an `@supports not` block: neutral accent and ring, black text on the brand unless the preset sets it.
- Custom properties are resolved where they are declared, so the derivation block repeats on every `[data-theme]` element. Rebranding a subtree needs a `data-theme` on it, not only `--brand`.
- Text on the brand switches from white to black at OKLCH lightness 0.6 (`--brand-text-switch`). Measured on 19 common brand colours in light and dark: every text pair 4.5:1 or better and every focus ring 3:1 or better. A mid-lightness brand can still fall short; the CMS should check contrast when a merchant saves a colour.
- The storefront moves off `@medusajs/ui` in later PRs: Tailwind v4 and a shim for the old classes, the CMS theme global, then components and screens. Rules: `docs/conventions/storefront-ui.md`.
