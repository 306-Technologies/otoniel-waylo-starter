import type { CmsPage as Page } from "@/lib/cms/types"
import type { CommerceData } from "@/lib/data/server/cms-commerce"
import type { HttpTypes } from "@medusajs/types"
import { useLivePreview } from "@payloadcms/live-preview-react"
import { useCallback, useRef, useState } from "react"
import CmsPage from "./cms-page"

type RequestHandler = NonNullable<
  Parameters<typeof useLivePreview<Page>>[0]["requestHandler"]
>

const isPage = (value: unknown): value is Page =>
  typeof value === "object" &&
  value !== null &&
  "id" in value &&
  typeof value.id === "number" &&
  "blocks" in value &&
  Array.isArray(value.blocks)

type Props = {
  page: Page
  commerce: CommerceData
  region: HttpTypes.StoreRegion | null
  /** `CMS_PUBLIC_ORIGIN`. Messages from any other origin are ignored. */
  serverURL: string
}

/**
 * A draft page in the CMS admin's live preview. Each unsaved edit goes through the storefront's
 * /preview/data route, which populates and maps it on the server; the browser never calls the
 * CMS. Products and categories for a new handle show after a save or reload.
 */
export default function CmsPreviewPage({
  page,
  commerce,
  region,
  serverURL,
}: Props) {
  const [problem, setProblem] = useState<"expired" | "failed" | null>(null)
  const last = useRef(page)

  const requestHandler = useCallback<RequestHandler>(
    async ({ endpoint, data }) => {
      try {
        const res = await fetch("/preview/data", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint, data: data.data }),
        })
        const next: unknown = res.ok ? await res.json() : null
        // The storefront's own route, already mapped; checked only for the fields used here.
        if (isPage(next)) {
          last.current = next
          setProblem(null)
          return Response.json(next)
        }
        setProblem(res.status === 401 ? "expired" : "failed")
      } catch {
        setProblem("failed")
      }
      // Keep showing the last good version.
      return Response.json(last.current)
    },
    []
  )

  const { data } = useLivePreview<Page>({
    initialData: page,
    serverURL,
    depth: 1,
    requestHandler,
  })

  return (
    <>
      {problem && (
        <div
          role="status"
          className="sticky top-0 z-50 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950"
        >
          {problem === "expired"
            ? "Preview expired. Save the page or reload the preview to keep seeing changes."
            : "Preview couldn't update. Your last change isn't shown yet."}
        </div>
      )}
      <CmsPage page={data} commerce={commerce} region={region} />
    </>
  )
}
