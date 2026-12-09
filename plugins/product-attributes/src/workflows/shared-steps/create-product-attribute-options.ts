import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { productAttributeService } from "./product-attribute-service"

export type CreateProductAttributeOptionsInput = {
  attribute_id: string
  options: { value: string; rank?: number }[]
}

export const createProductAttributeOptionsStep = createStep(
  "create-product-attribute-options",
  async ({ attribute_id, options }: CreateProductAttributeOptionsInput, { container }) => {
    if (!options.length) {
      return new StepResponse<{ ids: string[] }, string[]>({ ids: [] }, [])
    }
    const created = await productAttributeService(container).createProductAttributeOptions(
      options.map((option, index) => ({
        attribute_id,
        value: option.value,
        rank: option.rank ?? index,
      }))
    )
    const ids = created.map((option) => option.id)
    return new StepResponse({ ids }, ids)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }
    await productAttributeService(container).deleteProductAttributeOptions(ids)
  }
)
