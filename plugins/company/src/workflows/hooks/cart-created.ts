import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import { createCartWorkflow } from "@medusajs/medusa/core-flows"
import { getCompanyMembership } from "../../membership/get-company-membership"
import { COMPANY_MODULE } from "../../modules/company"

// Links a new cart to the signed-in customer's company. The company comes
// from the customer's employee record only; client input such as
// metadata.company_id is ignored (ADR 0003).
createCartWorkflow.hooks.cartCreated(
  async ({ cart }, { container }) => {
    const membership = cart.customer_id
      ? await getCompanyMembership(container, cart.customer_id)
      : null

    if (!membership) {
      return new StepResponse(undefined, null)
    }

    const link = container.resolve(ContainerRegistrationKeys.LINK)
    const pair = {
      [COMPANY_MODULE]: { company_id: membership.company_id },
      [Modules.CART]: { cart_id: cart.id },
    }
    await link.create(pair)

    return new StepResponse(undefined, pair)
  },
  async (pair, { container }) => {
    if (!pair) {
      return
    }

    const link = container.resolve(ContainerRegistrationKeys.LINK)
    await link.dismiss(pair)
  }
)
