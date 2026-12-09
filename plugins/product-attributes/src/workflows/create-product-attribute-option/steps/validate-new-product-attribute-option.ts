import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { isChoiceType } from "../../../attributes/values"
import { assertOptionValueFree, retrieveAttributeOrThrow } from "../../shared-steps/product-attribute-service"

export const validateNewProductAttributeOptionStep = createStep(
  "validate-new-product-attribute-option",
  async (input: { attribute_id: string; value: string }, { container }) => {
    const attribute = await retrieveAttributeOrThrow(container, input.attribute_id)
    if (!isChoiceType(attribute.type)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Options are only accepted for select and multi_select attributes"
      )
    }
    await assertOptionValueFree(container, attribute, input.value)
    return new StepResponse({ id: attribute.id, rank: attribute.options.length })
  }
)
