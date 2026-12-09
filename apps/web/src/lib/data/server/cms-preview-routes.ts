import "@tanstack/react-start/server-only"

import { mapPage } from "@/lib/cms/map"

import {
  COOKIE_LIFETIME_SECONDS,
  COOKIE_PREFIX,
  populatePreviewData,
  previewCookieHeader,
  previewCookieName,
  previewHeaders,
  previewSettings,
  scopeFromCookie,
  signPreviewValue,
  verifyPreviewValue,
  type PreviewSettings,
} from "./cms-preview"

// The /preview, /preview/data and /preview/exit handlers (docs/specs/content/README.md,
// "Preview"). Plain Request in, Response out, so they are tested without a server.

export const MAX_BODY_BYTES = 1024 * 1024
const ENDPOINT_PATTERN = /^pages\/([1-9][0-9]{0,15})$/
// Only names this storefront sets are echoed back in Set-Cookie.
const COOKIE_NAME_PATTERN = new RegExp(`^${COOKIE_PREFIX}[1-9][0-9]{0,15}$`)

const defaultRegion = () => {
  const region = import.meta.env.NEXT_PUBLIC_DEFAULT_REGION
  return typeof region === "string" && /^[a-z]{2}$/.test(region) ? region : "dk"
}

const nowSeconds = () => Math.floor(Date.now() / 1000)

/** Request cookies by name. Preview values are base64url, so no decoding is needed. */
export const parseCookies = (request: Request): Map<string, string> => {
  const cookies = new Map<string, string>()
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const index = part.indexOf("=")
    if (index < 1) continue
    const name = part.slice(0, index).trim()
    if (!cookies.has(name)) cookies.set(name, part.slice(index + 1).trim())
  }
  return cookies
}

const notFound = () =>
  new Response("Not found", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  })

const json = (
  settings: PreviewSettings,
  status: number,
  body: unknown
): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      ...previewHeaders(settings),
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
    },
  })

// Static text only: nothing from the request is written into it.
const EXPIRED_PAGE = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Preview expired</title></head>
<body style="font-family: system-ui, sans-serif; margin: 3rem auto; max-width: 32rem; padding: 0 1rem; line-height: 1.5">
<h1 style="font-size: 1.25rem">This preview link has expired</h1>
<p>Save the page, or reload the preview, to get a new link.</p>
</body>
</html>`

const refererOrigin = (request: Request): string | null => {
  try {
    return new URL(request.headers.get("referer") ?? "").origin
  } catch {
    return null
  }
}

/**
 * A browser opens /preview only from the CMS admin: in its live-preview iframe, or as a page
 * whose referrer is the CMS. A token link sent to a buyer is refused, so nobody can plant a
 * draft cookie on them. Clients without fetch metadata (not browsers) are let through.
 */
const isFromCmsAdmin = (request: Request, settings: PreviewSettings) => {
  const dest = request.headers.get("sec-fetch-dest")
  if (dest === null || dest === "iframe") return true
  return dest === "document" && refererOrigin(request) === settings.publicOrigin
}

/** GET /preview?token=: checks the CMS's token, sets that page's cookie and opens the page. */
export function handlePreviewStart(
  request: Request,
  settings: PreviewSettings | null = previewSettings(),
  now: number = nowSeconds()
): Response {
  if (!settings) return notFound()
  if (!isFromCmsAdmin(request, settings)) {
    return new Response("Open preview from the CMS", {
      status: 403,
      headers: {
        ...previewHeaders(settings),
        "Content-Type": "text/plain; charset=utf-8",
      },
    })
  }
  const token = new URL(request.url).searchParams.get("token")
  const scope = verifyPreviewValue(settings.secret, "token", token, now)
  if (!scope) {
    return new Response(EXPIRED_PAGE, {
      status: 401,
      headers: {
        ...previewHeaders(settings),
        "Content-Type": "text/html; charset=utf-8",
      },
    })
  }

  const cookie = signPreviewValue(settings.secret, "cookie", {
    id: scope.id,
    slug: scope.slug,
    exp: now + COOKIE_LIFETIME_SECONDS,
  })
  // Only a validated slug reaches the redirect, never anything else from the request.
  const path =
    scope.slug === "home"
      ? `/${defaultRegion()}`
      : `/${defaultRegion()}/${scope.slug}`
  return new Response(null, {
    status: 303,
    headers: {
      ...previewHeaders(settings),
      Location: path,
      "Set-Cookie": previewCookieHeader(
        previewCookieName(scope.id),
        cookie,
        COOKIE_LIFETIME_SECONDS
      ),
    },
  })
}

const isSameOrigin = (request: Request, settings: PreviewSettings) => {
  const site = request.headers.get("sec-fetch-site")
  if (site !== null) return site === "same-origin"
  const origin = request.headers.get("origin")
  return origin !== null && origin === settings.storefrontOrigin
}

const isJson = (request: Request) =>
  (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase() === "application/json"

/** The body as text, or null once it passes `limit` bytes. */
const readLimited = async (
  request: Request,
  limit: number
): Promise<string | null> => {
  const length = Number(request.headers.get("content-length") ?? "0")
  if (length > limit) return null
  if (!request.body) return ""
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(chunks))
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const MAX_DEPTH = 64

/**
 * The posted form data without references that would make the CMS populate another document
 * with the preview key: Lexical internal links (`fields.doc`) and any `relationTo` other than
 * `media` (removed from arrays, null elsewhere). The contract has neither, so nothing the storefront renders is lost; the cookie's
 * one-page scope then doesn't rest on the mapper alone.
 */
export const withoutPageLinks = (value: unknown, depth = 0): unknown => {
  if (depth > MAX_DEPTH) return null
  // A stripped item is removed, so Lexical never sees a null node.
  if (Array.isArray(value))
    return value
      .map((item) => withoutPageLinks(item, depth + 1))
      .filter((item) => item !== null)
  if (!isObject(value)) return value
  if (typeof value.relationTo === "string" && value.relationTo !== "media")
    return null
  const out: Record<string, unknown> = {}
  for (const [key, item] of Object.entries(value)) {
    if ((key === "doc" && depth > 0) || key === "__proto__") continue
    out[key] = withoutPageLinks(item, depth + 1)
  }
  return out
}

/**
 * POST /preview/data: `useLivePreview`'s request handler. Populates the admin's unsaved form
 * data through the CMS and answers with the page mapped to storefront props.
 */
export async function handlePreviewData(
  request: Request,
  settings: PreviewSettings | null = previewSettings(),
  now: number = nowSeconds()
): Promise<Response> {
  if (!settings) return notFound()
  if (!isSameOrigin(request, settings))
    return json(settings, 403, { message: "Cross-site request refused" })
  if (!isJson(request))
    return json(settings, 415, { message: "Send application/json" })
  // A valid preview cookie of any page before the body is read, so an anonymous caller can't
  // make the server parse 1 MiB. The cookie for the requested page is checked below.
  const cookies = parseCookies(request)
  const hasPreview = [...cookies].some(
    ([name, value]) =>
      COOKIE_NAME_PATTERN.test(name) &&
      scopeFromCookie(settings, name, value, now) !== null
  )
  if (!hasPreview) return json(settings, 401, { message: "Preview expired" })

  const text = await readLimited(request, MAX_BODY_BYTES)
  if (text === null) return json(settings, 413, { message: "Body too large" })

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return json(settings, 400, { message: "Invalid JSON" })
  }
  const endpoint = isObject(body) ? body.endpoint : undefined
  const data = isObject(body) ? body.data : undefined
  const match =
    typeof endpoint === "string" ? ENDPOINT_PATTERN.exec(endpoint) : null
  if (!match || !isObject(data))
    return json(settings, 400, { message: "Invalid preview request" })

  const safeData = withoutPageLinks(data)
  if (!isObject(safeData))
    return json(settings, 400, { message: "Invalid preview request" })

  const id = Number(match[1])
  const name = previewCookieName(id)
  const scope = scopeFromCookie(settings, name, cookies.get(name), now)
  if (!scope) return json(settings, 401, { message: "Preview expired" })

  const doc = await populatePreviewData(settings, id, safeData)
  const page = doc
    ? mapPage(doc, {
        mediaOrigin: process.env.CMS_MEDIA_URL,
        production: process.env.NODE_ENV === "production",
      })
    : null
  if (!page) return json(settings, 502, { message: "Preview unavailable" })
  // The cookie's page, whatever id the posted data claims.
  return json(settings, 200, { ...page, id })
}

/** GET /preview/exit[?id=]: clears one page's preview cookie, or all of them. */
export function handlePreviewExit(
  request: Request,
  settings: PreviewSettings | null = previewSettings()
): Response {
  if (!settings) return notFound()
  const id = new URL(request.url).searchParams.get("id")
  const names =
    id !== null
      ? /^[1-9][0-9]{0,15}$/.test(id)
        ? [previewCookieName(Number(id))]
        : []
      : [...parseCookies(request).keys()].filter((name) =>
          COOKIE_NAME_PATTERN.test(name)
        )
  const headers = new Headers(previewHeaders(settings))
  headers.set("Location", `/${defaultRegion()}`)
  for (const name of names) {
    headers.append("Set-Cookie", previewCookieHeader(name, "", 0))
  }
  return new Response(null, { status: 303, headers })
}
