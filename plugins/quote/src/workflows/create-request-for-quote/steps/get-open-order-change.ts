import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

// The order edit just opened on the quote's draft order. Read-only.
export const getOpenOrderChangeStep = createStep(
  "get-open-order-change",
  async (input: { order_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order_change",
      fields: ["id"],
      filters: { order_id: input.order_id, status: ["pending"] },
    })
    const changes: { id: string }[] = data

    if (!changes[0]) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `No open order edit was found for draft order ${input.order_id}`
      )
    }

    return new StepResponse(changes[0])
  }
)
