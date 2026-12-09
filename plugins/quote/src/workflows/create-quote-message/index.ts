import { emitEventStep } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertQuoteAccessStep } from "../shared-steps/assert-quote-access"
import {
  createQuoteMessageStep,
  type CreateQuoteMessageInput,
} from "../shared-steps/create-quote-message"
import { validateQuoteMessageStep } from "./steps/validate-quote-message"

// From the B2B Starter: a message between buyer and merchant, optionally
// about one line. Adds the open-quote and item checks, and the event.
export const createQuoteMessageWorkflow = createWorkflow(
  "create-quote-message",
  function (input: CreateQuoteMessageInput) {
    validateQuoteMessageStep(input)
    const message = createQuoteMessageStep(input)

    emitEventStep({
      eventName: "quote-message.created",
      data: transform({ message }, ({ message }) => ({
        id: message.id,
        quote_id: message.quote_id,
      })),
    }).config({ name: "emit-quote-message-created" })

    return new WorkflowResponse(message)
  }
)

export type StoreCreateQuoteMessageInput = {
  quote_id: string
  customer_id: string
  text: string
  item_id?: string | null
}

// Buyer messages: the access check, then the shared workflow.
export const storeCreateQuoteMessageWorkflow = createWorkflow(
  "store-create-quote-message",
  function (input: StoreCreateQuoteMessageInput) {
    assertQuoteAccessStep({
      quote_id: input.quote_id,
      customer_id: input.customer_id,
      permission: "shop",
      requireActiveCompany: true,
    })

    return new WorkflowResponse(
      createQuoteMessageWorkflow.runAsStep({ input })
    )
  }
)
