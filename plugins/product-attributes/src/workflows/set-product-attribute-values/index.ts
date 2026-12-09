import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteProductAttributeValuesStep } from "./steps/delete-product-attribute-values"
import { planProductAttributeValuesStep, type SetProductAttributeValuesInput } from "./steps/plan-product-attribute-values"
import { createProductAttributeValuesStep } from "./steps/create-product-attribute-values"
import { updateProductAttributeValuesStep } from "./steps/update-product-attribute-values"
import { validateProductForAttributeValuesStep } from "./steps/validate-product-for-attribute-values"

// Sets or removes a product's values for the listed attributes. Every value is
// checked before anything is written, so a bad one changes nothing. The event
// re-indexes the product.
export const setProductAttributeValuesWorkflow = createWorkflow(
  "set-product-attribute-values",
  function (input: SetProductAttributeValuesInput) {
    const productId = transform({ input }, ({ input }) => input.product_id)
    validateProductForAttributeValuesStep(productId)
    const plan = planProductAttributeValuesStep(input)
    const updates = transform({ plan }, ({ plan }) => plan.upserts)
    updateProductAttributeValuesStep(updates)
    const creates = transform({ plan }, ({ plan }) => ({ product_id: plan.product_id, upserts: plan.upserts }))
    createProductAttributeValuesStep(creates)
    const removals = transform({ plan }, ({ plan }) => plan.removals)
    deleteProductAttributeValuesStep(removals)
    const event = transform({ productId }, ({ productId }) => ({ id: productId }))
    emitEventStep({ eventName: "product.attribute-values-updated", data: event })
    return new WorkflowResponse(event)
  }
)
