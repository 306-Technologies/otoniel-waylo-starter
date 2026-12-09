import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type UpdateProductAttributeInput, updateProductAttributeStep } from "./steps/update-product-attribute"

// Changes an attribute's label, unit, rank or flags. The event re-indexes the
// products with a value for it, since `is_filterable` decides what is indexed.
export const updateProductAttributeWorkflow = createWorkflow(
  "update-product-attribute",
  function (input: UpdateProductAttributeInput) {
    const attribute = updateProductAttributeStep(input)
    emitEventStep({ eventName: "product-attribute.updated", data: attribute })
    return new WorkflowResponse(attribute)
  }
)
