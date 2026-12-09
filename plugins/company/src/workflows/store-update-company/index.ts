import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { StoreUpdateCompany } from "../../schemas/companies"
import { assertCompanyPermissionStep } from "../shared-steps/assert-company-permission"
import { updateCompanyWorkflow } from "../update-company"

// A buyer updates their own company's contact details. The permission check
// runs here, not only in the route, so it holds for every caller.
export const storeUpdateCompanyWorkflow = createWorkflow(
  "store-update-company",
  function (input: { customer_id: string; update: StoreUpdateCompany }) {
    const membership = assertCompanyPermissionStep({
      customer_id: input.customer_id,
      permission: "manage_company",
      requireActiveCompany: true,
    })
    const updateInput = transform(
      { input, membership },
      ({ input, membership }) => ({
        id: membership.company_id,
        update: input.update,
      })
    )

    return new WorkflowResponse(
      updateCompanyWorkflow.runAsStep({ input: updateInput })
    )
  }
)
