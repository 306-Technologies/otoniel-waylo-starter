import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"

// One transaction and the workflow's only step, so there is nothing to compensate.
export const removeImportProductsStep = createStep(
  "remove-import-products",
  async (input: { id: string; product_ids: string[] }, { container }) => {
    const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
    const [found] = await service.listImports({ id: input.id }, { select: ["id"] })
    if (!found) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import with id ${input.id} was not found`)
    }
    return new StepResponse(await service.removeImportProducts(input.id, input.product_ids))
  },
)
