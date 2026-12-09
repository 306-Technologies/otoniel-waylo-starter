import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteProductAttributeOptionStep } from "./steps/delete-product-attribute-option"

// Soft-deletes an option. Values keep its id, but every read drops options
// that no longer exist, and the event re-indexes the products that had it.
export const deleteProductAttributeOptionWorkflow = createWorkflow(
  "delete-product-attribute-option",
  function (input: { attribute_id: string; option_id: string }) {
    const deleted = deleteProductAttributeOptionStep(input)
    const event = transform({ deleted }, ({ deleted }) => ({ id: deleted.attribute_id }))
    emitEventStep({ eventName: "product-attribute.updated", data: event })
    return new WorkflowResponse(deleted)
  }
)
