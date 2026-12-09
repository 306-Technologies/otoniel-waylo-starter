import "@tanstack/react-start/server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

import { getCookies, setResponseHeader } from "@tanstack/react-start/server"

import { isValidSlug } from "@/lib/cms/rules"

// Live preview (docs/specs/content/README.md, "Preview"; ADR 0017, "Preview rules").
// The CMS mints tokens with the same secret (apps/cms/src/payload/preview.ts); the spec's
// test vector keeps the two sides in step.

const MIN_SECRET_LENGTH = 32
export const TOKEN_LIFETIME_SECONDS = 10 * 60
export const COOKIE_LIFETIME_SECONDS = 4 * 60 * 60
/** Clock difference allowed between the CMS and storefront servers. */
const CLOCK_SKEW_SECONDS = 60
const MAX_VALUE_LENGTH = 512
export const COOKIE_PREFIX = "__Host-waylo-preview-"

export type PreviewSettings = {
  secret: string
  apiKey: string
  /** `CMS_PUBLIC_ORIGIN`: the only CMS value sent to the browser. */
  publicOrigin: string
  /** `CMS_URL`: server-only, may be a private address. */
  cmsUrl: string
  /** `NEXT_PUBLIC_BASE_URL`'s origin, for the data route's `Origin` check. */
  storefrontOrigin: string | null
}

export type PreviewScope = { id: number; slug: string; exp: number }

type Purpose = "token" | "cookie"

/** A bare origin (no path, query or credentials), `https://` only in production. */
export const parseOrigin = (
  value: string | undefined,
  production: boolean
): string | null => {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.origin !== value.replace(/\/$/, "")) return null
    if (
      production ? url.protocol !== "https:" : !/^https?:$/.test(url.protocol)
    )
      return null
    return url.origin
  } catch {
    return null
  }
}

/**
 * The preview settings, or null when preview is off: the secret or API key is unset or shorter
 * than 32 characters, `CMS_PUBLIC_ORIGIN` isn't a valid origin, or `CMS_URL` is unset (or not
 * `https://` in production).
 */
export const previewSettings = (
  env: NodeJS.ProcessEnv = process.env
): PreviewSettings | null => {
  const production = env.NODE_ENV === "production"
  const secret = env.CMS_PREVIEW_SECRET ?? ""
  const apiKey = env.CMS_PREVIEW_API_KEY ?? ""
  if (secret.length < MIN_SECRET_LENGTH || apiKey.length < MIN_SECRET_LENGTH)
    return null
  const publicOrigin = parseOrigin(env.CMS_PUBLIC_ORIGIN, production)
  if (!publicOrigin) return null
  const cmsUrl = env.CMS_URL
  if (!cmsUrl || (production && !cmsUrl.startsWith("https://"))) return null
  let storefrontOrigin: string | null = null
  try {
    storefrontOrigin = env.NEXT_PUBLIC_BASE_URL
      ? new URL(env.NEXT_PUBLIC_BASE_URL).origin
      : null
  } catch {
    storefrontOrigin = null
  }
  return { secret, apiKey, publicOrigin, cmsUrl, storefrontOrigin }
}

const hmac = (secret: string, purpose: Purpose, body: string) =>
  createHmac("sha256", secret).update(`${purpose}.${body}`).digest()

/** `<body>.<signature>` (see the spec). */
export const signPreviewValue = (
  secret: string,
  purpose: Purpose,
  { id, slug, exp }: PreviewScope
): string => {
  const body = Buffer.from(`${id}|${slug}|${exp}`).toString("base64url")
  return `${body}.${hmac(secret, purpose, body).toString("base64url")}`
}

const BASE64URL = /^[A-Za-z0-9_-]+$/

/** The page a signed value opens, or null when it is forged, malformed or expired. */
export const verifyPreviewValue = (
  secret: string,
  purpose: Purpose,
  value: unknown,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): PreviewScope | null => {
  if (typeof value !== "string" || value.length > MAX_VALUE_LENGTH) return null
  const parts = value.split(".")
  if (parts.length !== 2) return null
  const [body, signature] = parts
  if (!BASE64URL.test(body) || !BASE64URL.test(signature)) return null

  const expected = hmac(secret, purpose, body)
  const given = Buffer.from(signature, "base64url")
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return null

  const fields = Buffer.from(body, "base64url").toString("utf8").split("|")
  if (fields.length !== 3) return null
  const [idText, slug, expText] = fields
  if (!/^[1-9][0-9]{0,15}$/.test(idText) || !/^[0-9]{1,12}$/.test(expText))
    return null
  const id = Number(idText)
  const exp = Number(expText)
  if (!Number.isSafeInteger(id) || !isValidSlug(slug)) return null

  const lifetime =
    purpose === "token" ? TOKEN_LIFETIME_SECONDS : COOKIE_LIFETIME_SECONDS
  if (exp <= nowSeconds || exp > nowSeconds + lifetime + CLOCK_SKEW_SECONDS)
    return null
  return { id, slug, exp }
}

export const previewCookieName = (id: number) => `${COOKIE_PREFIX}${id}`

/** The `Set-Cookie` value for a page's preview cookie (attributes from ADR 0017). */
export const previewCookieHeader = (
  name: string,
  value: string,
  maxAge: number
) =>
  `${name}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=None; Partitioned`

/** The page's preview scope from its cookie, if it is valid and names that page. */
export const scopeFromCookie = (
  settings: PreviewSettings,
  name: string,
  value: string | undefined,
  nowSeconds?: number
): PreviewScope | null => {
  if (!name.startsWith(COOKIE_PREFIX)) return null
  const scope = verifyPreviewValue(settings.secret, "cookie", value, nowSeconds)
  return scope && previewCookieName(scope.id) === name ? scope : null
}

/** Sent on every preview response, so only the CMS admin can frame it and nothing caches it. */
export const previewHeaders = (settings: PreviewSettings) => ({
  "Content-Security-Policy": `frame-ancestors ${settings.publicOrigin}`,
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
})

const TIMEOUT_MS = 5_000

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const cmsHeaders = (settings: PreviewSettings) => ({
  Accept: "application/json",
  Authorization: `users API-Key ${settings.apiKey}`,
})

/**
 * The draft of one page, read by id with the preview key. Never cached, and separate from
 * the published read, so a draft can't reach the published cache.
 */
export async function readDraftPage(
  settings: PreviewSettings,
  id: number
): Promise<Record<string, unknown> | null> {
  try {
    const query = new URLSearchParams({ draft: "true", depth: "1" })
    const url = new URL(`/api/pages/${id}?${query}`, settings.cmsUrl)
    const res = await fetch(url, {
      headers: cmsHeaders(settings),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) return null
    const doc: unknown = await res.json()
    return isRecord(doc) ? doc : null
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`CMS draft page ${id} unavailable:`, error)
    }
    return null
  }
}

/**
 * Unsaved form data from the admin, populated by the CMS at depth 1 as a draft. The request is
 * built here; nothing from the browser is forwarded except `data`.
 */
export async function populatePreviewData(
  settings: PreviewSettings,
  id: number,
  data: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  try {
    const url = new URL(`/api/pages/${id}`, settings.cmsUrl)
    const res = await fetch(url, {
      method: "POST",
      headers: {
        ...cmsHeaders(settings),
        "Content-Type": "application/json",
        "X-Payload-HTTP-Method-Override": "GET",
      },
      body: JSON.stringify({ data, depth: 1, draft: true }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) return null
    const doc: unknown = await res.json()
    return isRecord(doc) ? doc : null
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`CMS preview data for page ${id} failed:`, error)
    }
    return null
  }
}

export type PreviewRead =
  | { status: "draft"; page: unknown; publicOrigin: string }
  | { status: "unavailable" }

/**
 * The draft for `slug` when this request carries a valid preview cookie for it, otherwise null
 * (render the published page). A match also sets the preview response headers.
 */
export async function readPreviewPage(
  slug: string
): Promise<PreviewRead | null> {
  const settings = previewSettings()
  if (!settings) return null
  let scope: PreviewScope | null = null
  for (const [name, value] of Object.entries(getCookies())) {
    const candidate = scopeFromCookie(settings, name, value)
    if (candidate?.slug === slug) {
      scope = candidate
      break
    }
  }
  if (!scope) return null

  for (const [name, value] of Object.entries(previewHeaders(settings))) {
    setResponseHeader(name, value)
  }
  const page = await readDraftPage(settings, scope.id)
  return page
    ? { status: "draft", page, publicOrigin: settings.publicOrigin }
    : { status: "unavailable" }
}
