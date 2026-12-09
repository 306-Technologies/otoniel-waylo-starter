import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { planNetTermsOrder } from "../../../credit/plan-net-terms-order"

export const resolveNetTermsOrderStep = createStep(
  "resolve-net-terms-order",
  async (input: { order_id: string }, { container }) => {
    const { plan } = await planNetTermsOrder(container, input.order_id)
    return new StepResponse(plan)
  }
)
