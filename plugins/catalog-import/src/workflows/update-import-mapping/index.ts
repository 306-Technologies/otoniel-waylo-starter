import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { Mapping } from "../../import/types"
import { buildImportPreviewStep } from "../shared-steps/build-import-preview"
import { loadImportFileStep } from "./steps/load-import-file"
import { replaceImportPreviewStep } from "./steps/replace-import-preview"

// Runs the preview again on the stored file with a new mapping, so a merchant fixes columns without uploading again.
export const updateImportMappingWorkflow = createWorkflow(
  "update-import-mapping",
  function (input: { id: string; mapping: Mapping }) {
    const file = loadImportFileStep(input.id)
    const preview = buildImportPreviewStep(
      transform({ input, file }, (data) => ({
        platform: data.file.platform,
        content: data.file.content,
        mapping: data.input.mapping,
        strict: true,
        image_base_url: data.file.image_base_url,
      })),
    )
    replaceImportPreviewStep(transform({ input, preview }, (data) => ({ id: data.input.id, preview: data.preview })))
    return new WorkflowResponse({ id: input.id })
  },
)
