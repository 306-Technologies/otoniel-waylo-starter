import type { ITaxModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

export const validateTaxRegionStep = createStep(
  "validate-tax-region",
  async (taxRegionId: string, { container }) => {
    const tax = container.resolve<ITaxModuleService>(Modules.TAX)
    const [region] = await tax.listTaxRegions({ id: taxRegionId }, { select: ["id"] })
    if (!region) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Tax region with id ${taxRegionId} was not found`)
    }
    return new StepResponse(region.id)
  }
)
