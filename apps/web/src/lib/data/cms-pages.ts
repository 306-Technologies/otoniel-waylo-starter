import { mapPage } from "@/lib/cms/map"
import type { CmsPage } from "@/lib/cms/types"
import {
  resolveCommerce,
  type CommerceData,
} from "@/lib/data/server/cms-commerce"
import { readPublishedPage } from "@/lib/data/server/cms-pages"
import { readPreviewPage } from "@/lib/data/server/cms-preview"
import { getRegion } from "@/lib/data/server/regions"
import type { HttpTypes } from "@medusajs/types"
import { createServerFn } from "@tanstack/react-start"

export type CmsPageResult =
  | {
      status: "found"
      page: CmsPage
      commerce: CommerceData
      region: HttpTypes.StoreRegion | null
      /** Set when rendering a draft in live preview. `serverURL` is `CMS_PUBLIC_ORIGIN`. */
      preview: { serverURL: string } | null
    }
  | { status: "missing" }
  | { status: "unavailable" }

const readString = (data: unknown, key: string): string | null => {
  if (typeof data !== "object" || data === null || !(key in data)) return null
  const value: unknown = Reflect.get(data, key)
  return typeof value === "string" ? value : null
}

const getCmsPageFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  // Callable from any client, so the input is checked, not just typed.
  .validator((data: unknown) => {
    const slug = readString(data, "slug")
    const countryCode = readString(data, "countryCode")
    if (slug === null || countryCode === null) {
      throw new Error("Invalid page request")
    }
    if (!/^[a-z]{2}$/.test(countryCode)) throw new Error("Invalid country code")
    return { slug, countryCode }
  })
  .handler(async ({ data }): Promise<CmsPageResult> => {
    // A draft only with a valid preview cookie for this slug, and never through the
    // published cache.
    const draft = await readPreviewPage(data.slug)
    if (draft?.status === "unavailable") return draft
    const read = draft
      ? ({ status: "found", page: draft.page } as const)
      : await readPublishedPage(data.slug)
    if (read.status !== "found") return read

    const page = mapPage(read.page, {
      mediaOrigin: process.env.CMS_MEDIA_URL,
      production: process.env.NODE_ENV === "production",
    })
    if (!page) return { status: "missing" }

    const [commerce, region] = await Promise.all([
      resolveCommerce(page.blocks, data.countryCode),
      getRegion(data.countryCode).catch(() => null),
    ])
    return {
      status: "found",
      page,
      commerce,
      region: region ?? null,
      preview: draft ? { serverURL: draft.publicOrigin } : null,
    }
  })

/** A published CMS page, mapped to plain props, with the products its blocks show. */
export const getCmsPage = (slug: string, countryCode: string) =>
  getCmsPageFn({ data: { slug, countryCode } })
