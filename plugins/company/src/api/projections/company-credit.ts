import type { InferTypeOf, MedusaContainer } from "@medusajs/framework/types"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../modules/company"
import type { CompanyCredit } from "../../modules/company/models"
import type CompanyModuleService from "../../modules/company/service"

export type CompanyCreditResponse = AdminApiComponents["schemas"]["CompanyCredit"]

type CompanyCreditRecord = Pick<
  InferTypeOf<typeof CompanyCredit>,
  | "id"
  | "status"
  | "credit_limit"
  | "currency_code"
  | "terms_days"
  | "created_at"
  | "updated_at"
> & { company_id: string }

const companyCreditFields = [
  "id",
  "company_id",
  "status",
  "credit_limit",
  "currency_code",
  "terms_days",
  "created_at",
  "updated_at",
] satisfies (keyof CompanyCreditRecord)[]

export function toCompanyCredit(
  credit: CompanyCreditRecord
): CompanyCreditResponse {
  return {
    id: credit.id,
    company_id: credit.company_id,
    status: credit.status,
    terms_days: credit.terms_days,
    credit_limit:
      credit.credit_limit === null ? null : Number(credit.credit_limit),
    currency_code: credit.currency_code,
    created_at: new Date(credit.created_at).toISOString(),
    updated_at: new Date(credit.updated_at).toISOString(),
  }
}

export async function readCompanyCredit(
  container: MedusaContainer,
  companyId: string
): Promise<CompanyCreditResponse | null> {
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  const [credit] = await companies.listCompanyCredits(
    { company: { id: companyId } },
    { select: companyCreditFields, take: 1 }
  )

  return credit ? toCompanyCredit(credit) : null
}
