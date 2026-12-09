import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { quantityRuleService } from "../../shared-steps/quantity-rule-service"

export const deleteProductQuantityRuleStep = createStep(
  "delete-product-quantity-rule",
  async (productId: string, { container }) => {
    const service = quantityRuleService(container)
    const [rule] = await service.listProductQuantityRules({ product_id: productId })
    if (!rule) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product with id ${productId} has no quantity rule`)
    }
    await service.softDeleteProductQuantityRules(rule.id)
    return new StepResponse({ id: rule.id }, rule.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await quantityRuleService(container).restoreProductQuantityRules(id)
  }
)
