import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { productAttributeService } from "../../shared-steps/product-attribute-service"

export const deleteProductAttributeOptionStep = createStep(
  "delete-product-attribute-option",
  async (input: { attribute_id: string; option_id: string }, { container }) => {
    const service = productAttributeService(container)
    const [option] = await service.listProductAttributeOptions(
      { id: input.option_id, attribute_id: input.attribute_id },
      { select: ["id"] }
    )
    if (!option) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Product attribute option with id ${input.option_id} was not found`
      )
    }
    await service.softDeleteProductAttributeOptions(option.id)
    return new StepResponse({ id: option.id, attribute_id: input.attribute_id }, option.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await productAttributeService(container).restoreProductAttributeOptions(id)
  }
)
