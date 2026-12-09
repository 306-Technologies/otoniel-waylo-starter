import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { updateProductsWorkflow } from "@medusajs/medusa/core-flows"
import type { UpdatePlan } from "./plan-catalog-update"

const toInput = (fields: UpdatePlan["product"]) => ({
  id: fields.id,
  title: fields.title,
  description: fields.description,
  images: fields.images,
  category_ids: fields.category_ids,
  tag_ids: fields.tag_ids,
  metadata: fields.metadata,
})

// Existing images keep their ids, so they aren't recreated. Compensation puts the previous fields back.
export const updateCatalogProductStep = createStep(
  "update-catalog-product",
  async (input: { product: UpdatePlan["product"]; previous: UpdatePlan["previous_product"] }, { container }) => {
    await updateProductsWorkflow(container).run({ input: { products: [toInput(input.product)] } })
    return new StepResponse(undefined, input.previous)
  },
  async (previous, { container }) => {
    if (!previous) return
    await updateProductsWorkflow(container).run({ input: { products: [toInput(previous)] } })
  },
)
