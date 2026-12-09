import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { createProductVariantsWorkflow, deleteProductVariantsWorkflow } from "@medusajs/medusa/core-flows"
import type { UpdatePlan } from "./plan-catalog-update"

export const createCatalogVariantsStep = createStep(
  "create-catalog-variants",
  async (input: { product_id: string; currency_code: string; variants: UpdatePlan["new_variants"] }, { container }) => {
    if (!input.variants.length) {
      return new StepResponse<{ key: string; id: string }[], string[]>([], [])
    }
    const { result } = await createProductVariantsWorkflow(container).run({
      input: {
        product_variants: input.variants.map(({ amount, key: _key, ...variant }) => ({
          ...variant,
          product_id: input.product_id,
          prices: [{ currency_code: input.currency_code, amount }],
        })),
      },
    })
    const created = input.variants.flatMap((variant) => {
      const match = result.find((candidate) => (variant.sku ? candidate.sku === variant.sku : candidate.title === variant.title))
      return match ? [{ key: variant.key, id: match.id }] : []
    })
    return new StepResponse(created, result.map(({ id }) => id))
  },
  async (ids, { container }) => {
    if (!ids?.length) return
    await deleteProductVariantsWorkflow(container).run({ input: { ids } })
  },
)
