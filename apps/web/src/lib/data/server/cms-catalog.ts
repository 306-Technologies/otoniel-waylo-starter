import "@tanstack/react-start/server-only"

// docs/specs/content/catalog.md, "Reading (storefront)".
const TIMEOUT_MS = 1_500
const CACHE_MS = 10_000
const MAX_IDS = 100
const MEDUSA_ID = /^[a-z]+_[A-Za-z0-9]{1,64}$/

type Entry = { docs: Map<string, Record<string, unknown>>; expires: number }

// One entry per id list, so a page shown many times in a row costs one CMS call. Errors and
// timeouts are never stored.
const cache = new Map<string, Entry>()

/** For tests. */
export const clearCatalogCache = () => cache.clear()

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/**
 * The CMS documents for these Medusa category ids, keyed by Medusa id, at `depth=1` so their
 * `image` is a media document. The ids must come from categories Medusa just returned for this
 * buyer. Archived documents are left out. No key, a CMS error or a timeout gives an empty map:
 * the caller renders from Medusa alone.
 */
export async function readCatalogCategories(
  medusaIds: string[]
): Promise<Map<string, Record<string, unknown>>> {
  const base = process.env.CMS_URL
  const key = process.env.CMS_STOREFRONT_API_KEY
  const ids = [...new Set(medusaIds.filter((id) => MEDUSA_ID.test(id)))]
    .sort()
    .slice(0, MAX_IDS)
  if (!base || !key || !ids.length) return new Map()

  const cacheKey = ids.join(",")
  const now = Date.now()
  const hit = cache.get(cacheKey)
  if (hit && hit.expires > now) return hit.docs

  try {
    const query = new URLSearchParams({
      "where[medusaId][in]": ids.join(","),
      locale: "en",
      "fallback-locale": "en",
      depth: "1",
      limit: String(ids.length),
    })
    const res = await fetch(new URL(`/api/catalog-categories?${query}`, base), {
      headers: {
        Accept: "application/json",
        Authorization: `users API-Key ${key}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`CMS catalog request failed: ${res.status}`)
    const body: unknown = await res.json()
    if (!isObject(body) || !Array.isArray(body.docs)) {
      throw new Error("CMS catalog response has no docs")
    }

    const docs = new Map<string, Record<string, unknown>>()
    for (const doc of body.docs) {
      if (!isObject(doc) || doc.archived === true) continue
      if (typeof doc.medusaId === "string" && ids.includes(doc.medusaId)) {
        docs.set(doc.medusaId, doc)
      }
    }
    // Keys are the id lists pages use, so few; the cap only guards against surprises.
    if (cache.size >= 100) cache.clear()
    cache.set(cacheKey, { docs, expires: now + CACHE_MS })
    return docs
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn("CMS catalog categories unavailable:", error)
    }
    return new Map()
  }
}
