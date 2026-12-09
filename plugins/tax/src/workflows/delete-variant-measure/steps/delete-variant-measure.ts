import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { taxRuleService } from "../../shared-steps/tax-rule-data"

export const deleteVariantMeasureStep = createStep(
  "delete-variant-measure",
  async (variantId: string, { container }) => {
    const service = taxRuleService(container)
    const [measure] = await service.listVariantMeasures({ variant_id: variantId })
    if (!measure) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product variant with id ${variantId} has no net content`)
    }
    await service.softDeleteVariantMeasures(measure.id)
    return new StepResponse({ id: measure.id }, measure.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await taxRuleService(container).restoreVariantMeasures(id)
  }
)
