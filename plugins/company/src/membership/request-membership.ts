import { MedusaError } from "@medusajs/framework/utils"
import type { CompanyMembership } from "@waylo-commerce/types"

// Membership loaded by the load-company-membership middleware, kept per
// request without widening Medusa's request type.
const membershipByRequest = new WeakMap<object, CompanyMembership | null>()

export function setRequestMembership(
  req: object,
  membership: CompanyMembership | null,
) {
  membershipByRequest.set(req, membership)
}

export function getRequestMembership(req: object): CompanyMembership | null {
  if (!membershipByRequest.has(req)) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      "Company membership was not loaded for this route. Register loadCompanyMembership in src/api/middlewares.ts.",
    )
  }

  return membershipByRequest.get(req) ?? null
}
