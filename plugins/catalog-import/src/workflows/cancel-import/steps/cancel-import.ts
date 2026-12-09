import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"

// Products already imported stay; the rest end skipped. The runner stops after the product it is on.
export const cancelImportStep = createStep("cancel-import", async (id: string, { container }) => {
  const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
  const [found] = await service.listImports({ id }, { select: ["id"] })
  if (!found) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import with id ${id} was not found`)
  }
  if (!(await service.endImport(id, "canceled", null))) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only a running import can be canceled")
  }
  return new StepResponse(undefined)
})
