import { emitEventStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createProductAttributeOptionsStep } from "../shared-steps/create-product-attribute-options"
import { type CreateProductAttributeInput, createProductAttributeStep } from "./steps/create-product-attribute"

// Adds an attribute, with its options for choice types. No product has a
// value yet, so nothing is re-indexed.
export const createProductAttributeWorkflow = createWorkflow(
  "create-product-attribute",
  function (input: CreateProductAttributeInput) {
    const attribute = createProductAttributeStep(input)
    const options = transform({ input, attribute }, ({ input, attribute }) => ({
      attribute_id: attribute.id,
      options: input.options ?? [],
    }))
    createProductAttributeOptionsStep(options)
    emitEventStep({ eventName: "product-attribute.created", data: attribute })
    return new WorkflowResponse(attribute)
  }
)
