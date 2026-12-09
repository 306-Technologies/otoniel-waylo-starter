import "@tanstack/react-start/server-only"

import {
  DEFAULT_SITE_THEME,
  parseSiteTheme,
  type SiteTheme,
} from "@/lib/theme"

// Short enough that a merchant sees a saved change on the next reload, long
// enough that busy pages don't call the CMS on every request.
const CACHE_MS = 10_000
// A slow or missing CMS must never hold up a page. It renders the default theme.
const TIMEOUT_MS = 1_500

let cached: { theme: SiteTheme; expires: number } | null = null

/**
 * The storefront theme and logo from the CMS `theme` global (public REST read).
 * Returns the default theme when `CMS_URL` is unset or the CMS doesn't answer,
 * and keeps serving the last good theme while the CMS is down.
 */
export async function getTheme(): Promise<SiteTheme> {
  const now = Date.now()
  if (cached && cached.expires > now) return cached.theme

  const base = process.env.CMS_URL
  if (!base) return DEFAULT_SITE_THEME

  try {
    // depth=1 so the logo arrives as a media document, not an id.
    const url = new URL("/api/globals/theme?depth=1", base)
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (!res.ok) throw new Error(`CMS theme request failed: ${res.status}`)
    const theme = parseSiteTheme(await res.json(), {
      mediaOrigin: process.env.CMS_MEDIA_URL,
      production: process.env.NODE_ENV === "production",
    })
    cached = { theme, expires: now + CACHE_MS }
    return theme
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("Using the default theme:", error)
    }
    const fallback = cached?.theme ?? DEFAULT_SITE_THEME
    // Retry after a short pause rather than on every request.
    cached = { theme: fallback, expires: now + CACHE_MS / 4 }
    return fallback
  }
}
