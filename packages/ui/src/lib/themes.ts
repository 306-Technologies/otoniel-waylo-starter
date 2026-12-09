/**
 * Theme presets shipped in `styles/tokens.css`. "default" is the unscoped
 * `:root` block; every other preset is a `[data-theme="<name>"]` block.
 * Adding a preset: add its CSS block, then its name here.
 */
export const THEME_PRESETS = ["default", "ocean", "forest"] as const

export type ThemePreset = (typeof THEME_PRESETS)[number]

export const THEME_MODES = ["light", "dark", "system"] as const

export type ThemeMode = (typeof THEME_MODES)[number]

/** `--brand` in the default preset. */
export const DEFAULT_BRAND_COLOUR = "#f26b1d"

const HEX_COLOUR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i

/**
 * Returns a merchant-entered brand colour as lowercase `#rrggbb`, or `null` when
 * it isn't a 3- or 6-digit hex colour. The storefront writes the result into a
 * `style` attribute, so anything else must be rejected, not passed through.
 */
export function parseBrandColour(value: unknown): string | null {
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  if (!HEX_COLOUR.test(trimmed)) return null
  const hex = trimmed.slice(1).toLowerCase()
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex
  return `#${full}`
}

/** `--brand-text-switch` in `styles/tokens.css`. Keep the two in step. */
const BRAND_TEXT_SWITCH = 0.6

/**
 * Text colour on a brand-coloured surface: black or white, chosen the same way
 * `tokens.css` derives `--primary-foreground` (OKLab lightness against
 * `--brand-text-switch`). The storefront writes it next to `--brand` so
 * browsers without relative colour syntax still get readable buttons.
 * Expects the output of `parseBrandColour`.
 */
export function brandForeground(hex: string): "#000000" | "#ffffff" {
  const channel = (offset: number) => {
    const c = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  const [r, g, b] = [channel(1), channel(3), channel(5)]
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  return lightness < BRAND_TEXT_SWITCH ? "#ffffff" : "#000000"
}

export type StorefrontTheme = {
  preset: ThemePreset
  mode: ThemeMode
  /** Validated `#rrggbb`, or null to keep the preset's brand colour. */
  brand: string | null
}

export const DEFAULT_THEME: StorefrontTheme = {
  preset: "default",
  mode: "light",
  brand: null,
}

/**
 * Turns the CMS `theme` global (or anything else) into a theme the storefront
 * can render. Unknown presets and modes fall back to the defaults, and the
 * brand colour goes through `parseBrandColour`, so the result is safe to write
 * into attributes.
 */
export function parseTheme(value: unknown): StorefrontTheme {
  if (typeof value !== "object" || value === null) return DEFAULT_THEME
  const record = value as Record<string, unknown>
  const preset = THEME_PRESETS.find((p) => p === record.preset)
  const mode = THEME_MODES.find((m) => m === record.mode)
  return {
    preset: preset ?? DEFAULT_THEME.preset,
    mode: mode ?? DEFAULT_THEME.mode,
    brand: parseBrandColour(record.brandColour),
  }
}
