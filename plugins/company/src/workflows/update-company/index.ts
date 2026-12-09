import {
  emitEventStep,
  updateCustomerGroupsStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { AdminUpdateCompany } from "../../schemas/companies"
import { resolveCompanyCurrencyStep } from "../shared-steps/resolve-company-currency"
import { pickCustomerGroupNameStep } from "../shared-steps/pick-customer-group-name"
import { updateCompanyStep } from "./steps/update-company"
import { validateCompanyUpdateStep } from "./steps/validate-company-update"

export type UpdateCompanyWorkflowInput = {
  id: string
  update: AdminUpdateCompany
}

// Updates a company. Status changes follow the allowed transitions, and
// pending to active is the approval. A new name renames the customer group so
// merchants can find it when targeting price lists.
export const updateCompanyWorkflow = createWorkflow(
  "update-company",
  function (input: UpdateCompanyWorkflowInput) {
    const plan = validateCompanyUpdateStep(input)

    when(
      "check-currency",
      { input },
      ({ input }) => input.update.currency_code !== undefined
    ).then(() => {
      resolveCompanyCurrencyStep({ currency_code: input.update.currency_code })
    })

    when("rename-customer-group", { plan }, ({ plan }) => plan.renamed).then(
      () => {
        const nameInput = transform({ input, plan }, ({ input, plan }) => ({
          name: input.update.name ?? "",
          current_group_id: plan.customer_group_id,
        }))
        const groupName = pickCustomerGroupNameStep(nameInput)
        const groupUpdate = transform(
          { plan, groupName },
          ({ plan, groupName }) => ({
            selector: { id: plan.customer_group_id },
            update: { name: groupName },
          })
        )

        updateCustomerGroupsStep(groupUpdate)
      }
    )

    const company = updateCompanyStep(input)
    const eventData = transform({ company }, ({ company }) => ({
      id: company.id,
    }))

    emitEventStep({ eventName: "company.updated", data: eventData }).config({
      name: "emit-company-updated",
    })

    when("emit-company-approved", { plan }, ({ plan }) => plan.approved).then(
      () => {
        emitEventStep({
          eventName: "company.approved",
          data: eventData,
        }).config({ name: "emit-company-approved" })
      }
    )

    return new WorkflowResponse(company)
  }
)
