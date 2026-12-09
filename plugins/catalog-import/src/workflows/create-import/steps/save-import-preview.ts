import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"
import type { NewImport, Preview } from "../../../modules/catalog-import/types"

export const saveImportPreviewStep = createStep(
  "save-import-preview",
  async (input: NewImport & { content: string; preview: Preview }, { container }) => {
    const id = await container
      .resolve<ImportModuleService>(IMPORT_MODULE)
      .createImportPreview(input)
    return new StepResponse({ id }, id)
  },
  async (id, { container }) => {
    if (!id) return
    await container.resolve<ImportModuleService>(IMPORT_MODULE).deleteImports(id)
  },
)
