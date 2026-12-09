import { createHmac } from "node:crypto"

import type { LivePreviewConfig } from "payload"

import { validateSlug } from "./content-rules"

// Live preview tokens (docs/specs/content/README.md, "Preview"). The storefront checks them with
// the same secret; the spec's test vector keeps the two sides in step.

export const PREVIEW_SECRET_MIN_LENGTH = 32
export const TOKEN_LIFETIME_SECONDS = 10 * 60

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString("base64url")

/** `<body>.<signature>`, signed for `purpose` so a token can't be used as a cookie value. */
export const signPreviewValue = (
  secret: string,
  purpose: "token" | "cookie",
  { id, slug, exp }: { id: number; slug: string; exp: number },
) => {
  const body = base64url(`${id}|${slug}|${exp}`)
  const signature = createHmac("sha256", secret)
    .update(`${purpose}.${body}`)
    .digest("base64url")
  return `${body}.${signature}`
}

/** A bare origin (scheme, host, port), or null. `https://` only in production. */
export const parseOrigin = (
  value: string | undefined,
  production: boolean,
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
 * The `livePreview` config for pages, or undefined when preview is off: `CMS_PREVIEW_SECRET`
 * shorter than 32 characters, or `STOREFRONT_URL` not a valid origin.
 */
export const pagesLivePreview = ({
  env,
  production,
  now = () => Date.now(),
}: {
  env: NodeJS.ProcessEnv
  production: boolean
  now?: () => number
}): LivePreviewConfig | undefined => {
  const secret = env.CMS_PREVIEW_SECRET ?? ""
  const storefront = parseOrigin(env.STOREFRONT_URL, production)
  if (secret.length < PREVIEW_SECRET_MIN_LENGTH || !storefront) return undefined

  return {
    // Runs on the CMS server on page load and on save; only the URL reaches the browser.
    url: ({ data }) => {
      const id: unknown = data?.id
      const slug: unknown = data?.slug
      if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1)
        return null
      if (typeof slug !== "string" || validateSlug(slug) !== true) return null

      const exp = Math.floor(now() / 1000) + TOKEN_LIFETIME_SECONDS
      const token = signPreviewValue(secret, "token", { id, slug, exp })
      return `${storefront}/preview?${new URLSearchParams({ token })}`
    },
  }
}
