import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearDefaultAddressesStep } from "../shared-steps/clear-default-addresses"
import { checkCompanyExistsStep } from "./steps/check-company-exists"
import {
  createCompanyAddressStep,
  type CreateCompanyAddressStepInput,
} from "./steps/create-company-address"

// Adds an address to a company. A new default first frees the slot held by
// the previous default of that type; if the insert fails, that rolls back.
export const createCompanyAddressWorkflow = createWorkflow(
  "create-company-address",
  function (input: CreateCompanyAddressStepInput) {
    checkCompanyExistsStep({ company_id: input.company_id })

    when("clear-previous-default", { input }, ({ input }) =>
      Boolean(input.address.is_default)
    ).then(() => {
      const clearInput = transform({ input }, ({ input }) => ({
        company_id: input.company_id,
        type: input.address.type,
      }))
      clearDefaultAddressesStep(clearInput)
    })

    return new WorkflowResponse(createCompanyAddressStep(input))
  }
)
