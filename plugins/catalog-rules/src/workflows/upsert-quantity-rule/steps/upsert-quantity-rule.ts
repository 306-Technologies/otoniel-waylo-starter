import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { quantityRuleService } from "../../shared-steps/quantity-rule-service"

export type UpsertQuantityRuleInput = {
  variant_id: string
  sold_by: "unit" | "case"
  min_quantity: number
  increment: number
}

type Previous =
  | { created: string }
  | { updated: { id: string; sold_by: "unit" | "case"; min_quantity: number; increment: number } }

export const upsertQuantityRuleStep = createStep(
  "upsert-quantity-rule",
  async (input: UpsertQuantityRuleInput, { container }) => {
    const service = quantityRuleService(container)
    const fields = { sold_by: input.sold_by, min_quantity: input.min_quantity, increment: input.increment }
    let existing = (await service.listQuantityRules({ variant_id: input.variant_id }))[0]

    if (!existing) {
      try {
        const created = await service.createQuantityRules({ variant_id: input.variant_id, ...fields })
        return new StepResponse<{ id: string }, Previous>({ id: created.id }, { created: created.id })
      } catch (error) {
        // A concurrent save created it first (unique per variant): update that one.
        existing = (await service.listQuantityRules({ variant_id: input.variant_id }))[0]
        if (!existing) {
          throw error
        }
      }
    }

    await service.updateQuantityRules({ id: existing.id, ...fields })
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
      await service.deleteQuantityRules(previous.created)
      return
    }
    await service.updateQuantityRules(previous.updated)
  }
)
