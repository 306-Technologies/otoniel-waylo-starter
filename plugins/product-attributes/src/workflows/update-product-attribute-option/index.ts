import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  type UpdateProductAttributeOptionInput,
  updateProductAttributeOptionStep,
} from "./steps/update-product-attribute-option"

// Renames or reorders an option. Products keep it by id, and are re-indexed
// because the index holds the option's text.
export const updateProductAttributeOptionWorkflow = createWorkflow(
  "update-product-attribute-option",
  function (input: UpdateProductAttributeOptionInput) {
    const option = updateProductAttributeOptionStep(input)
    const event = transform({ option }, ({ option }) => ({ id: option.attribute_id }))
    emitEventStep({ eventName: "product-attribute.updated", data: event })
    return new WorkflowResponse(option)
  }
)
