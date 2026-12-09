import { MedusaError } from "@medusajs/framework/utils"

export type CmsSyncConfig = { url: URL; apiKey: string }

type Env = Readonly<Record<string, string | undefined>>

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"])

// Printable ASCII with no spaces. Anything else makes fetch throw an error whose message
// contains the whole Authorization header, key included.
const API_KEY_PATTERN = /^[\x21-\x7e]+$/

const invalid = (message: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, message)

// ADR 0019: with CMS_SYNC_URL unset the plugin records nothing. Anything else that is wrong is a
// configuration mistake, not "off", so it throws at startup. Messages name the variables, never
// their values.
export function cmsSyncConfig(env: Env = process.env): CmsSyncConfig | null {
  const raw = env.CMS_SYNC_URL?.trim()
  if (!raw) return null
  const apiKey = env.CMS_SYNC_API_KEY?.trim()
  if (!apiKey) throw invalid("CMS_SYNC_URL is set but CMS_SYNC_API_KEY is not")
  if (!API_KEY_PATTERN.test(apiKey)) {
    throw invalid(
      "CMS_SYNC_API_KEY must be printable ASCII with no spaces or line breaks",
    )
  }
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw invalid("CMS_SYNC_URL is not a valid URL")
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw invalid("CMS_SYNC_URL must be an http(s) URL")
  }
  if (url.username || url.password || url.search || url.hash) {
    throw invalid(
      "CMS_SYNC_URL must not contain credentials, a query string or a fragment",
    )
  }
  // Payload serves its REST API at /api on the CMS host, and requests are built from the root.
  if (url.pathname !== "/") {
    throw invalid("CMS_SYNC_URL must be the CMS origin, with no path")
  }
  // Plain http sends the sync key in the clear. It is allowed for a CMS on this machine, or on a
  // private network when CMS_SYNC_ALLOW_HTTP=true, and never in production.
  if (url.protocol === "http:") {
    const allowed =
      LOOPBACK_HOSTS.has(url.hostname) || env.CMS_SYNC_ALLOW_HTTP === "true"
    if (!allowed || env.NODE_ENV === "production") {
      throw invalid(
        "CMS_SYNC_URL must use https, except for localhost or with CMS_SYNC_ALLOW_HTTP=true outside production",
      )
    }
  }
  return { url, apiKey }
}
