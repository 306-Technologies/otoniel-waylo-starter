import { createCustomerAccountWorkflow } from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import type { StoreCreateCompany } from "../../schemas/companies"
import { addEmployeeWorkflow } from "../add-employee"
import { createCompanyWorkflow } from "../create-company"
import { releaseAuthIdentityOnFailureStep } from "./steps/release-auth-identity-on-failure"
import { validateSignupStep } from "./steps/validate-signup"

export type SignupCompanyInput = StoreCreateCompany & {
  auth_identity_id: string
  // The signed-in customer, or unset for a registration token.
  customer_id?: string
}

// Company signup in one transaction: the customer account (registration
// token only), the company with its customer group, and the caller as its
// owner. Any failure rolls all of it back. The company is pending when the
// tenant requires merchant approval.
export const signupCompanyWorkflow = createWorkflow(
  "signup-company",
  function (input: SignupCompanyInput) {
    const validateInput = transform({ input }, ({ input }) => ({
      customer_id: input.customer_id,
      has_customer_details: Boolean(input.customer),
    }))
    const plan = validateSignupStep(validateInput)

    const createdCustomer = when(
      "create-customer-account",
      { input },
      ({ input }) => !input.customer_id
    ).then(() => {
      const accountInput = transform({ input }, ({ input }) => ({
        authIdentityId: input.auth_identity_id,
        customerData: {
          email: input.customer?.email,
          first_name: input.customer?.first_name,
          last_name: input.customer?.last_name,
          phone: input.customer?.phone,
        },
      }))

      const customer = createCustomerAccountWorkflow.runAsStep({
        input: accountInput,
      })

      releaseAuthIdentityOnFailureStep({
        auth_identity_id: input.auth_identity_id,
      })

      return customer
    })

    const customerId = transform(
      { input, createdCustomer },
      ({ input, createdCustomer }) => input.customer_id ?? createdCustomer?.id ?? ""
    )
    const companyInput = transform({ input, plan }, ({ input, plan }) => ({
      ...input.company,
      status: plan.status,
    }))
    const company = createCompanyWorkflow.runAsStep({ input: companyInput })
    const ownerInput = transform(
      { company, customerId },
      ({ company, customerId }) => ({
        company_id: company.id,
        customer_id: customerId,
        role: "owner" as const,
      })
    )

    addEmployeeWorkflow.runAsStep({ input: ownerInput })

    return new WorkflowResponse(company)
  }
)
