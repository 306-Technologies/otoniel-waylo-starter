import type { MedusaContainer } from "@medusajs/framework/types"
import type { CompanyCreditStatus } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../modules/company"
import type CompanyModuleService from "../modules/company/service"

export type CompanyNetTerms = {
  status: CompanyCreditStatus
  terms_days: number
  credit_limit: number | null
  currency_code: string | null
}

export async function getCompanyNetTerms(
  container: MedusaContainer,
  companyId: string
): Promise<CompanyNetTerms | null> {
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  const [credit] = await companies.listCompanyCredits(
    { company: { id: companyId } },
    {
      select: ["status", "terms_days", "credit_limit", "currency_code"],
      take: 1,
    }
  )

  if (!credit) {
    return null
  }

  return {
    status: credit.status,
    terms_days: credit.terms_days,
    credit_limit:
      credit.credit_limit === null ? null : Number(credit.credit_limit),
    currency_code: credit.currency_code,
  }
}
