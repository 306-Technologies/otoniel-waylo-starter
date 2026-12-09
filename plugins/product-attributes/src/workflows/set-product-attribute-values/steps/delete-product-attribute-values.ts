import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { productAttributeService } from "../../shared-steps/product-attribute-service"

export const deleteProductAttributeValuesStep = createStep(
  "delete-product-attribute-values",
  async (ids: string[], { container }) => {
    if (!ids.length) {
      return new StepResponse({ count: 0 }, [] as string[])
    }
    await productAttributeService(container).softDeleteProductAttributeValues(ids)
    return new StepResponse({ count: ids.length }, ids)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }
    await productAttributeService(container).restoreProductAttributeValues(ids)
  }
)
