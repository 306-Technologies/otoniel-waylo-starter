import { isObject, mapImage, type MapOptions } from "@/lib/cms/map"
import type { CmsImage } from "@/lib/cms/types"
import {
  brandForeground,
  DEFAULT_THEME,
  parseTheme,
  type StorefrontTheme,
} from "@waylo-commerce/ui/lib/themes"
import type { CSSProperties } from "react"

/**
 * A light and a dark version of one image. Either both are set or both are null: when the
 * CMS has only one, it is used for both.
 */
export type ImagePair =
  | { light: CmsImage; dark: CmsImage }
  | { light: null; dark: null }

/** The CMS `theme` global as the storefront renders it: the shared theme plus logo and icon. */
export type SiteTheme = StorefrontTheme & {
  /** The full logo. Empty shows the icon (or brand square) and store name. */
  logo: ImagePair
  /** Square logo icon: the browser tab icon, and the mark next to the store name. */
  icon: ImagePair
}

const NO_IMAGES: ImagePair = { light: null, dark: null }

export const DEFAULT_SITE_THEME: SiteTheme = {
  ...DEFAULT_THEME,
  logo: NO_IMAGES,
  icon: NO_IMAGES,
}

const field = (value: unknown, key: string): unknown =>
  isObject(value) ? value[key] : undefined

/** Each image goes through `mapImage`, so only one from `CMS_MEDIA_URL` with an allowed type is kept. */
const mapPair = (value: unknown, options: MapOptions): ImagePair => {
  const light = mapImage(field(value, "light"), options)
  const dark = mapImage(field(value, "dark"), options)
  if (light) return { light, dark: dark ?? light }
  if (dark) return { light: dark, dark }
  return NO_IMAGES
}

/**
 * `<link rel="icon">` tags from the logo icon. The browser picks one by its own colour scheme,
 * which is what its tab bar follows. Without an icon, `/favicon.ico` stays in use.
 */
export function iconLinks(
  theme: SiteTheme | undefined
): { rel: "icon"; href: string; media?: string }[] {
  const icon = theme?.icon
  if (!icon?.light) return []
  // Sources are narrowest first: the 400 px thumbnail, or the original when it is smaller.
  const href = (image: CmsImage) => image.sources[0]?.url ?? image.url
  if (icon.light.url === icon.dark.url) {
    return [{ rel: "icon", href: href(icon.light) }]
  }
  return [
    {
      rel: "icon",
      href: href(icon.light),
      media: "(prefers-color-scheme: light)",
    },
    {
      rel: "icon",
      href: href(icon.dark),
      media: "(prefers-color-scheme: dark)",
    },
  ]
}

/** Turns the CMS `theme` global (read at `depth=1`) into a `SiteTheme`. */
export function parseSiteTheme(value: unknown, options: MapOptions): SiteTheme {
  return {
    ...parseTheme(value),
    logo: mapPair(field(value, "logo"), options),
    icon: mapPair(field(value, "icon"), options),
  }
}

/**
 * Attributes for `<html>` that apply a theme (docs/conventions/storefront-ui.md).
 * `theme` must come from `parseTheme`, which validates the brand colour before
 * it reaches the `style` attribute.
 */
export function themeAttributes(theme: StorefrontTheme) {
  const style: Record<string, string> = {}
  if (theme.brand) {
    style["--brand"] = theme.brand
    // For browsers without relative colour syntax; matches the CSS derivation.
    style["--primary-foreground"] = brandForeground(theme.brand)
  }
  return {
    "data-theme": theme.preset === "default" ? undefined : theme.preset,
    className: theme.mode === "dark" ? "dark" : undefined,
    "data-mode": theme.mode === "dark" ? "dark" : "light",
    style: style as CSSProperties,
  }
}

/**
 * Inline script for `mode: "system"`: sets the `dark` class from the visitor's
 * device before first paint and follows changes. Static text, no CMS input.
 */
export const SYSTEM_MODE_SCRIPT = `(function(){var q=window.matchMedia("(prefers-color-scheme: dark)"),h=document.documentElement;function a(){h.classList.toggle("dark",q.matches);h.setAttribute("data-mode",q.matches?"dark":"light")}a();q.addEventListener("change",a)})()`
