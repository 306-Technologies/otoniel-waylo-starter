import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ImportPlatform } from "@waylo-commerce/types"
import { lookUpCatalog } from "../../import/catalog-lookup"
import { convertFile } from "../../import/convert-file"
import { buildPreview } from "../../import/plan"
import type { Mapping } from "../../import/types"

export type BuildImportPreviewInput = {
  platform: ImportPlatform
  content: string
  mapping?: Mapping
  strict: boolean
  image_base_url: string | null
}

// Parses the file and plans every product against the catalog. Reads only.
export const buildImportPreviewStep = createStep(
  "build-import-preview",
  async (input: BuildImportPreviewInput, { container }) => {
    const converted = convertFile(input.platform, Buffer.from(input.content, "base64"), input.mapping, {
      strict: input.strict,
      imageBaseUrl: input.image_base_url,
    })
    const lookup = await lookUpCatalog(container, converted.products)
    return new StepResponse(buildPreview(converted, lookup))
  },
)
