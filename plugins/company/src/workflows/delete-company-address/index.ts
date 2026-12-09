import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  deleteCompanyAddressStep,
  type DeleteCompanyAddressStepInput,
} from "./steps/delete-company-address"

// Deletes one of a company's addresses.
export const deleteCompanyAddressWorkflow = createWorkflow(
  "delete-company-address",
  function (input: DeleteCompanyAddressStepInput) {
    return new WorkflowResponse(deleteCompanyAddressStep(input))
  }
)
