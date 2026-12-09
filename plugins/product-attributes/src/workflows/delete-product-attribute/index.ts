import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteProductAttributeStep } from "./steps/delete-product-attribute"

// Soft-deletes the attribute with its options and every product's value for
// it. The event re-indexes those products, found through the deleted values.
export const deleteProductAttributeWorkflow = createWorkflow("delete-product-attribute", function (id: string) {
  const deleted = deleteProductAttributeStep(id)
  emitEventStep({ eventName: "product-attribute.deleted", data: deleted })
  return new WorkflowResponse(deleted)
})
