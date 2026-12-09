import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { ImportPlatform } from "@waylo-commerce/types"
import type { Mapping } from "../../import/types"
import { buildImportPreviewStep } from "../shared-steps/build-import-preview"
import { saveImportPreviewStep } from "./steps/save-import-preview"
import { validateImportSettingsStep } from "./steps/validate-import-settings"

export type CreateImportInput = {
  platform: ImportPlatform
  filename: string
  content: string
  currency_code: string
  sales_channel_id: string
  stock_location_id: string | null
  image_base_url: string | null
  mapping?: Mapping
}

// Stores an uploaded export as a preview. Nothing is written to the catalog until it is confirmed (ADR 0022).
export const createImportWorkflow = createWorkflow(
  "create-import",
  function (input: CreateImportInput) {
    const settings = validateImportSettingsStep(
      transform({ input }, ({ input: data }) => ({
        currency_code: data.currency_code,
        sales_channel_id: data.sales_channel_id,
        stock_location_id: data.stock_location_id,
      })),
    )
    const preview = buildImportPreviewStep(
      transform({ input }, ({ input: data }) => ({
        platform: data.platform,
        content: data.content,
        mapping: data.mapping,
        strict: false,
        image_base_url: data.image_base_url,
      })),
    )
    const saved = saveImportPreviewStep(
      transform({ input, settings, preview }, (data) => ({
        ...data.settings,
        platform: data.input.platform,
        filename: data.input.filename,
        image_base_url: data.input.image_base_url,
        content: data.input.content,
        preview: data.preview,
      })),
    )
    return new WorkflowResponse(saved)
  },
)
