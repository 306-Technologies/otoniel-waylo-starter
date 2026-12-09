import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { updateProductVariantsWorkflow } from "@medusajs/medusa/core-flows"
import type { UpdatePlan } from "./plan-catalog-update"

// Never with prices: the variant workflows replace a variant's whole price list (see set prices).
export const updateCatalogVariantsStep = createStep(
  "update-catalog-variants",
  async (input: { updates: UpdatePlan["variant_updates"]; previous: UpdatePlan["previous_variants"] }, { container }) => {
    if (input.updates.length) {
      await updateProductVariantsWorkflow(container).run({ input: { product_variants: input.updates } })
    }
    return new StepResponse(undefined, input.previous)
  },
  async (previous, { container }) => {
    if (!previous?.length) return
    await updateProductVariantsWorkflow(container).run({
      input: {
        product_variants: previous,
      },
    })
  },
)
