import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type {
  CreateCompanyAddress,
  UpdateCompanyAddress,
} from "../../schemas/addresses"
import { createCompanyAddressWorkflow } from "../create-company-address"
import { deleteCompanyAddressWorkflow } from "../delete-company-address"
import { assertCompanyPermissionStep } from "../shared-steps/assert-company-permission"
import { updateCompanyAddressWorkflow } from "../update-company-address"

// Buyer address changes: the manage_company check, then the same workflows
// the admin uses, with the company taken from the buyer's membership.
const managesCompany = (customerId: string) =>
  assertCompanyPermissionStep({
    customer_id: customerId,
    permission: "manage_company",
    requireActiveCompany: true,
  })

export const storeCreateCompanyAddressWorkflow = createWorkflow(
  "store-create-company-address",
  function (input: { customer_id: string; address: CreateCompanyAddress }) {
    const membership = managesCompany(input.customer_id)
    const createInput = transform(
      { input, membership },
      ({ input, membership }) => ({
        company_id: membership.company_id,
        address: input.address,
      })
    )

    return new WorkflowResponse(
      createCompanyAddressWorkflow.runAsStep({ input: createInput })
    )
  }
)

export const storeUpdateCompanyAddressWorkflow = createWorkflow(
  "store-update-company-address",
  function (input: {
    customer_id: string
    address_id: string
    update: UpdateCompanyAddress
  }) {
    const membership = managesCompany(input.customer_id)
    const updateInput = transform(
      { input, membership },
      ({ input, membership }) => ({
        company_id: membership.company_id,
        address_id: input.address_id,
        update: input.update,
      })
    )

    return new WorkflowResponse(
      updateCompanyAddressWorkflow.runAsStep({ input: updateInput })
    )
  }
)

export const storeDeleteCompanyAddressWorkflow = createWorkflow(
  "store-delete-company-address",
  function (input: { customer_id: string; address_id: string }) {
    const membership = managesCompany(input.customer_id)
    const deleteInput = transform(
      { input, membership },
      ({ input, membership }) => ({
        company_id: membership.company_id,
        address_id: input.address_id,
      })
    )

    return new WorkflowResponse(
      deleteCompanyAddressWorkflow.runAsStep({ input: deleteInput })
    )
  }
)
