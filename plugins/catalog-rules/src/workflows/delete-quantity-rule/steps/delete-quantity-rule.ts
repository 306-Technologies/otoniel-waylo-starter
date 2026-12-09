import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { quantityRuleService } from "../../shared-steps/quantity-rule-service"

export const deleteQuantityRuleStep = createStep(
  "delete-quantity-rule",
  async (variantId: string, { container }) => {
    const service = quantityRuleService(container)
    const [rule] = await service.listQuantityRules({ variant_id: variantId })
    if (!rule) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product variant with id ${variantId} has no quantity rule`)
    }
    await service.softDeleteQuantityRules(rule.id)
    return new StepResponse({ id: rule.id }, rule.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await quantityRuleService(container).restoreQuantityRules(id)
  }
)
