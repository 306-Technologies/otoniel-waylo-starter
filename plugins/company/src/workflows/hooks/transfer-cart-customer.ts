import { MedusaError } from "@medusajs/framework/utils"
import { transferCartCustomerWorkflow } from "@medusajs/medusa/core-flows"
import { getCartTransferChecks } from "../../cart-checks"
import { getCartCompany } from "../../carts/cart-company"
import { getCompanyMembership } from "../../membership/get-company-membership"

// A company cart carries that company's prices, so it can only move to an
// active employee of the same company. Carts without a company move freely;
// the order is linked to the buyer's company when it is placed. Checks other
// plugins register (approvals) run first.
transferCartCustomerWorkflow.hooks.validate(async ({ input }, { container }) => {
  const { company_id, customer_id } = await getCartCompany(container, input.id)

  // Signing in again "transfers" the buyer's own cart to themselves; that
  // changes nothing, so the other plugins' checks don't apply.
  if (customer_id !== input.customer_id) {
    for (const check of getCartTransferChecks()) {
      await check(container, {
        cart_id: input.id,
        customer_id: input.customer_id,
      })
    }
  }

  if (!company_id) {
    return
  }

  const membership = await getCompanyMembership(container, input.customer_id)

  if (membership?.company_id !== company_id || membership.status !== "active") {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "This cart belongs to another company.",
      "permission_denied"
    )
  }
})
