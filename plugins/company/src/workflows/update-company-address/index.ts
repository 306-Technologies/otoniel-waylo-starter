import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearDefaultAddressesStep } from "../shared-steps/clear-default-addresses"
import { planCompanyAddressUpdateStep } from "./steps/plan-company-address-update"
import {
  updateCompanyAddressStep,
  type UpdateCompanyAddressStepInput,
} from "./steps/update-company-address"

// Updates one of a company's addresses. Becoming the default (or moving a
// default to the other type) first frees the target type's default slot; if
// the update fails, that rolls back.
export const updateCompanyAddressWorkflow = createWorkflow(
  "update-company-address",
  function (input: UpdateCompanyAddressStepInput) {
    const plan = planCompanyAddressUpdateStep(input)

    when("clear-previous-default", { plan }, ({ plan }) =>
      plan.takes_default_slot
    ).then(() => {
      const clearInput = transform({ input, plan }, ({ input, plan }) => ({
        company_id: input.company_id,
        type: plan.type,
        except_id: input.address_id,
      }))
      clearDefaultAddressesStep(clearInput)
    })

    return new WorkflowResponse(updateCompanyAddressStep(input))
  }
)
