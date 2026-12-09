import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { productAttributeService, retrieveAttributeOrThrow } from "../../shared-steps/product-attribute-service"

export const deleteProductAttributeStep = createStep(
  "delete-product-attribute",
  async (id: string, { container }) => {
    await retrieveAttributeOrThrow(container, id)
    await productAttributeService(container).softDeleteProductAttributes(id)
    return new StepResponse({ id }, id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await productAttributeService(container).restoreProductAttributes(id)
  }
)
