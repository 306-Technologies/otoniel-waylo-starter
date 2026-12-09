import "@tanstack/react-start/server-only"

import { isValidSlug } from "@/lib/cms/rules"

// docs/specs/content/README.md, "Reading a page".
const CACHE_MS = 10_000
const CACHE_ENTRIES = 500
const TIMEOUT_MS = 1_500

export type PageRead =
  | { status: "found"; page: unknown }
  | { status: "missing" }
  | { status: "unavailable" }

type Entry = { page: unknown | null; expires: number }

// A found page and a confirmed miss, per slug. Map keeps insertion order, so the first key is
// the least recently used one. Errors and timeouts are never stored.
const cache = new Map<string, Entry>()

const remember = (slug: string, page: unknown | null, now: number) => {
  cache.delete(slug)
  cache.set(slug, { page, expires: now + CACHE_MS })
  while (cache.size > CACHE_ENTRIES) {
    const oldest = cache.keys().next().value
    if (oldest === undefined) break
    cache.delete(oldest)
  }
}

/** For tests. */
export const clearPageCache = () => cache.clear()

/**
 * The published page with this slug, from the CMS REST API (anonymous, so published only).
 * `unavailable` means the CMS didn't answer; callers decide the fallback.
 */
export async function readPublishedPage(slug: string): Promise<PageRead> {
  // Checked before any fetch, so a bad slug never reaches the CMS.
  if (typeof slug !== "string" || !isValidSlug(slug))
    return { status: "missing" }

  // No CMS configured: there are no CMS pages, so other slugs 404 and home uses the code page.
  const base = process.env.CMS_URL
  if (!base) return { status: "missing" }

  const now = Date.now()
  const hit = cache.get(slug)
  if (hit && hit.expires > now) {
    // Refresh its place in the LRU order.
    cache.delete(slug)
    cache.set(slug, hit)
    return hit.page === null
      ? { status: "missing" }
      : { status: "found", page: hit.page }
  }

  // Concurrent requests for the same slug share one CMS call.
  const pending = inFlight.get(slug)
  if (pending) return pending
  const request = fetchPage(slug, base, now).finally(() =>
    inFlight.delete(slug)
  )
  inFlight.set(slug, request)
  return request
}

const inFlight = new Map<string, Promise<PageRead>>()

async function fetchPage(
  slug: string,
  base: string,
  now: number
): Promise<PageRead> {
  try {
    const query = new URLSearchParams({
      "where[slug][equals]": slug,
      depth: "1",
      limit: "1",
    })
    const url = new URL(`/api/pages?${query}`, base)
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) throw new Error(`CMS page request failed: ${res.status}`)
    const body: unknown = await res.json()
    const docs =
      typeof body === "object" && body !== null && "docs" in body
        ? body.docs
        : null
    if (!Array.isArray(docs)) throw new Error("CMS page response has no docs")

    const page: unknown = docs[0] ?? null
    remember(slug, page, now)
    return page === null ? { status: "missing" } : { status: "found", page }
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      console.warn(`CMS page "${slug}" unavailable:`, error)
    }
    return { status: "unavailable" }
  }
}
