import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"
import type { Preview } from "../../../modules/catalog-import/types"

// One transaction and the workflow's last step, so there is nothing to compensate: a failure leaves the old
// preview as it was.
export const replaceImportPreviewStep = createStep(
  "replace-import-preview",
  async (input: { id: string; preview: Preview }, { container }) => {
    const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
    const [current] = await service.listImports({ id: input.id }, { select: ["id"] })
    if (!current) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import with id ${input.id} was not found`)
    }
    await service.replaceImportPreview(input.id, input.preview)
    return new StepResponse(undefined)
  },
)
