import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getCompanyMembership } from "../../../membership/get-company-membership"

type OrderRow = {
  id: string
  customer_id?: string | null
  company?: { id: string } | null
  cart?: { company?: { id: string } | null } | null
}

// The company an order belongs to: its cart's company, else the buyer's
// current company (a guest cart claimed at sign-in). Null when it is already
// linked or has no company, which makes linking idempotent. Read-only.
export const resolveOrderCompanyStep = createStep(
  "resolve-order-company",
  async (input: { order_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id", "company.id", "cart.company.id"],
      filters: { id: input.order_id },
    })
    const [order]: (OrderRow | undefined)[] = data

    if (!order || order.company) {
      return new StepResponse({ company_id: null })
    }

    const fromCart = order.cart?.company?.id
    const membership =
      !fromCart && order.customer_id
        ? await getCompanyMembership(container, order.customer_id)
        : null

    return new StepResponse({
      company_id: fromCart ?? membership?.company_id ?? null,
    })
  }
)
