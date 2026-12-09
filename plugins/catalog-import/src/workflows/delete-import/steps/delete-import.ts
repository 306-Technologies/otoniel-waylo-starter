import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"

// Products the import already wrote stay in the catalog.
export const deleteImportStep = createStep(
  "delete-import",
  async (id: string, { container }) => {
    const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
    const [found] = await service.listImports({ id }, { select: ["id", "status"] })
    if (!found) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import with id ${id} was not found`)
    }
    if (found.status === "running") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "A running import can't be deleted")
    }
    await service.softDeleteImports(id)
    return new StepResponse(undefined, id)
  },
  async (id, { container }) => {
    if (!id) return
    await container.resolve<ImportModuleService>(IMPORT_MODULE).restoreImports(id)
  },
)
