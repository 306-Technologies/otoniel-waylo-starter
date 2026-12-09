import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type CreditCompany = {
  currency_code: string
  credit: { credit_limit: number | null; currency_code: string | null } | null
}

// Not found for an unknown or deleted company. Read-only, so no compensation.
export const loadCreditCompanyStep = createStep(
  "load-credit-company",
  async (input: { company_id: string }, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const company = await companies.retrieveCompany(input.company_id, {
      select: ["id", "currency_code"],
    })
    const [credit] = await companies.listCompanyCredits(
      { company: { id: input.company_id } },
      { select: ["credit_limit", "currency_code"], take: 1 }
    )

    return new StepResponse<CreditCompany>({
      currency_code: company.currency_code,
      credit: credit
        ? {
            credit_limit:
              credit.credit_limit === null ? null : Number(credit.credit_limit),
            currency_code: credit.currency_code,
          }
        : null,
    })
  }
)
