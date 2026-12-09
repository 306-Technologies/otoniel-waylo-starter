import "@tanstack/react-start/server-only"

import {
  DEFAULT_SIGN_IN_PANEL,
  parseSignInPanel,
  type SignInPanel,
} from "@/lib/cms/sign-in-panel"

// docs/specs/content, "Sign-in panel".
const CACHE_MS = 60_000
// A slow or missing CMS must never hold up the sign-in page. It renders the built-in panel.
const TIMEOUT_MS = 1_500

let cached: { panel: SignInPanel; expires: number } | null = null

/** For tests. */
export const clearSignInPanelCache = () => {
  cached = null
}

/**
 * The sign-in panel from the CMS `sign-in-panel` global, read with the `storefront` API key.
 * Returns the built-in panel when `CMS_URL` or the key is unset or the CMS doesn't answer,
 * and keeps serving the last good panel while the CMS is down.
 */
export async function getSignInPanel(): Promise<SignInPanel> {
  const now = Date.now()
  if (cached && cached.expires > now) return cached.panel

  const base = process.env.CMS_URL
  const key = process.env.CMS_STOREFRONT_API_KEY
  if (!base || !key) return DEFAULT_SIGN_IN_PANEL

  try {
    // depth=1 so the image arrives as a media document, not an id.
    const url = new URL("/api/globals/sign-in-panel?depth=1", base)
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        Authorization: `users API-Key ${key}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok)
      throw new Error(`CMS sign-in panel request failed: ${res.status}`)
    const panel = parseSignInPanel(await res.json(), {
      mediaOrigin: process.env.CMS_MEDIA_URL,
      production: process.env.NODE_ENV === "production",
    })
    cached = { panel, expires: now + CACHE_MS }
    return panel
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("Using the built-in sign-in panel:", error)
    }
    const fallback = cached?.panel ?? DEFAULT_SIGN_IN_PANEL
    // Retry after a short pause rather than on every request.
    cached = { panel: fallback, expires: now + CACHE_MS / 4 }
    return fallback
  }
}
