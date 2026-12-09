import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createProductAttributeOptionsStep } from "../shared-steps/create-product-attribute-options"
import { validateNewProductAttributeOptionStep } from "./steps/validate-new-product-attribute-option"

export type CreateProductAttributeOptionInput = { attribute_id: string; value: string; rank?: number }

// Adds a choice to a select or multi-select attribute, last unless a rank is
// given.
export const createProductAttributeOptionWorkflow = createWorkflow(
  "create-product-attribute-option",
  function (input: CreateProductAttributeOptionInput) {
    const attribute = validateNewProductAttributeOptionStep(input)
    const options = transform({ input, attribute }, ({ input, attribute }) => ({
      attribute_id: attribute.id,
      options: [{ value: input.value, rank: input.rank ?? attribute.rank }],
    }))
    const created = createProductAttributeOptionsStep(options)
    const result = transform({ created }, ({ created }) => ({ id: created.ids[0] ?? "" }))
    const event = transform({ attribute }, ({ attribute }) => ({ id: attribute.id }))
    emitEventStep({ eventName: "product-attribute.updated", data: event })
    return new WorkflowResponse(result)
  }
)
