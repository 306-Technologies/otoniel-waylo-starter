import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { getCompanyBalance } from "../../../../../../credit/get-company-balance"
import { getCompanyNetTerms } from "../../../../../../credit/get-company-net-terms"
import type { CompanyCreditBalance } from "../../../../../../credit/net-terms-balance"
import { COMPANY_MODULE } from "../../../../../../modules/company"
import type CompanyModuleService from "../../../../../../modules/company/service"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ credit_balance: CompanyCreditBalance | null }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  await companies.retrieveCompany(req.params.id, { select: ["id"] })

  const credit = await getCompanyNetTerms(req.scope, req.params.id)

  res.status(200).json({
    credit_balance: credit
      ? await getCompanyBalance(req.scope, req.params.id, credit)
      : null,
  })
}
