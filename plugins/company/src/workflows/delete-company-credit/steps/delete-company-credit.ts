import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { CompanyCreditStatus } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

type Compensation = {
  id: string
  company_id: string
  status: CompanyCreditStatus
  terms_days: number
  credit_limit: number | null
  currency_code: string | null
}

// A hard delete: soft-deleting the credit row cascades up the one-to-one and
// soft-deletes the company with it.
export const deleteCompanyCreditStep = createStep(
  "delete-company-credit",
  async (input: { company_id: string }, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.retrieveCompany(input.company_id, { select: ["id"] })
    const [credit] = await companies.listCompanyCredits(
      { company: { id: input.company_id } },
      {
        select: ["id", "status", "terms_days", "credit_limit", "currency_code"],
        take: 1,
      }
    )

    if (!credit) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Company ${input.company_id} has no net terms`
      )
    }

    await companies.deleteCompanyCredits(credit.id)

    return new StepResponse<{ id: string }, Compensation>(
      { id: credit.id },
      {
        id: credit.id,
        company_id: input.company_id,
        status: credit.status,
        terms_days: credit.terms_days,
        credit_limit:
          credit.credit_limit === null ? null : Number(credit.credit_limit),
        currency_code: credit.currency_code,
      }
    )
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.createCompanyCredits(previous)
  }
)
