import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { quantityRuleService } from "../../shared-steps/quantity-rule-service"

export type UpsertProductQuantityRuleInput = {
  product_id: string
  sold_by: "unit" | "case"
  min_quantity: number
  increment: number
}

type Previous =
  | { created: string }
  | { updated: { id: string; sold_by: "unit" | "case"; min_quantity: number; increment: number } }

export const upsertProductQuantityRuleStep = createStep(
  "upsert-product-quantity-rule",
  async (input: UpsertProductQuantityRuleInput, { container }) => {
    const service = quantityRuleService(container)
    const fields = { sold_by: input.sold_by, min_quantity: input.min_quantity, increment: input.increment }
    let existing = (await service.listProductQuantityRules({ product_id: input.product_id }))[0]

    if (!existing) {
      try {
        const created = await service.createProductQuantityRules({ product_id: input.product_id, ...fields })
        return new StepResponse<{ id: string }, Previous>({ id: created.id }, { created: created.id })
      } catch (error) {
        // A concurrent save created it first (unique per product): update that one.
        existing = (await service.listProductQuantityRules({ product_id: input.product_id }))[0]
        if (!existing) {
          throw error
        }
      }
    }

    await service.updateProductQuantityRules({ id: existing.id, ...fields })
    return new StepResponse<{ id: string }, Previous>(
      { id: existing.id },
      {
        updated: {
          id: existing.id,
          sold_by: existing.sold_by,
          min_quantity: existing.min_quantity,
          increment: existing.increment,
        },
      }
    )
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service = quantityRuleService(container)
    if ("created" in previous) {
      await service.deleteProductQuantityRules(previous.created)
      return
    }
    await service.updateProductQuantityRules(previous.updated)
  }
)
