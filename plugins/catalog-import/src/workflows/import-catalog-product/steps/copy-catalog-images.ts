import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { z } from "@medusajs/framework/zod"
import { allowPrivateImages, fetchImage, ImageError } from "../../../import/fetch-image"
import { shown, slugify } from "../../../import/values"

export const IMPORTED_IMAGES = "import_images"

const Metadata = z.object({ [IMPORTED_IMAGES]: z.record(z.string(), z.string()).optional() }).catchall(z.unknown())
const ProductRows = z.array(z.object({ metadata: Metadata.nullable(), images: z.array(z.object({ url: z.string() })).nullable() }))

export type CopiedImages = { urls: string[]; imported: Record<string, string>; warnings: string[] }

// Each image is downloaded and stored in our file storage (S3 when configured), and the product keeps our URL, so
// images survive the old store closing. The source URL is kept in metadata so a re-import doesn't copy it again.
export const copyCatalogImagesStep = createStep(
  "copy-catalog-images",
  async (input: { product_id: string | null; handle: string; sources: string[] }, { container }) => {
    let imported: Record<string, string> = {}
    let onProduct = new Set<string>()
    if (input.product_id) {
      const { data } = await container
        .resolve(ContainerRegistrationKeys.QUERY)
        .graph({ entity: "product", fields: ["metadata", "images.url"], filters: { id: input.product_id } })
      const [existing] = ProductRows.parse(data)
      imported = existing?.metadata?.[IMPORTED_IMAGES] ?? {}
      onProduct = new Set((existing?.images ?? []).map(({ url }) => url))
    }
    const files = container.resolve(Modules.FILE)
    const options = { allowPrivate: allowPrivateImages(), production: process.env.NODE_ENV === "production" }
    const created: string[] = []
    const urls: string[] = []
    const warnings: string[] = []
    for (const [index, source] of input.sources.entries()) {
      const known = imported[source]
      if (known) {
        // Imported before: kept if still on the product, left out if the merchant removed it.
        if (onProduct.has(known)) {
          urls.push(known)
        }
        continue
      }
      try {
        const image = await fetchImage(source, options)
        const file = await files.createFiles({
          filename: `${slugify(input.handle) || "image"}-${index + 1}.${image.extension}`,
          mimeType: image.mimeType,
          content: image.bytes.toString("base64"),
          access: "public",
        })
        created.push(file.id)
        urls.push(file.url)
        imported = { ...imported, [source]: file.url }
      } catch (error) {
        const reason = error instanceof ImageError ? error.message : "it couldn't be stored"
        warnings.push(`Image "${shown(source)}" wasn't imported: ${reason}`)
      }
    }
    return new StepResponse<CopiedImages, string[]>({ urls, imported, warnings }, created)
  },
  async (created, { container }) => {
    if (!created?.length) return
    await container.resolve(Modules.FILE).deleteFiles(created)
  },
)
