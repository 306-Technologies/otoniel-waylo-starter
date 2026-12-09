import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  assertOptionValueFree,
  productAttributeService,
  retrieveAttributeOrThrow,
} from "../../shared-steps/product-attribute-service"

export type UpdateProductAttributeOptionInput = {
  attribute_id: string
  option_id: string
  value?: string
  rank?: number
}

export const updateProductAttributeOptionStep = createStep(
  "update-product-attribute-option",
  async ({ attribute_id, option_id, ...fields }: UpdateProductAttributeOptionInput, { container }) => {
    const attribute = await retrieveAttributeOrThrow(container, attribute_id)
    const option = attribute.options.find((candidate) => candidate.id === option_id)
    if (!option) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Product attribute option with id ${option_id} was not found`
      )
    }
    if (fields.value !== undefined) {
      await assertOptionValueFree(container, attribute, fields.value, option_id)
    }
    await productAttributeService(container).updateProductAttributeOptions({ id: option_id, ...fields })
    return new StepResponse(
      { id: option_id, attribute_id },
      { id: option_id, value: option.value, rank: option.rank }
    )
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await productAttributeService(container).updateProductAttributeOptions(previous)
  }
)
