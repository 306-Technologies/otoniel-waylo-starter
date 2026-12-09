import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  assertCompanyPermission,
  type CompanyPermissionCheck,
} from "../../membership/assert-company-permission"
import { getCompanyMembership } from "../../membership/get-company-membership"

export type AssertCompanyPermissionStepInput = CompanyPermissionCheck & {
  customer_id: string
}

// Loads the customer's membership and checks the permission. Every company
// workflow a buyer can start runs this first, so the rule holds for any
// caller (storefront, Waylo AI, scripts), not only for routes. Read-only, so
// no compensation.
export const assertCompanyPermissionStep = createStep(
  "assert-company-permission",
  async (input: AssertCompanyPermissionStepInput, { container }) => {
    const membership = assertCompanyPermission(
      await getCompanyMembership(container, input.customer_id),
      input,
    )

    return new StepResponse(membership)
  },
)
