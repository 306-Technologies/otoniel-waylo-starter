import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { StoreApiComponents } from "@waylo-commerce/types"
import { getCompanyNetTerms } from "../../../../../credit/get-company-net-terms"
import { assertCompanyPermission } from "../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../membership/request-membership"

type StoreCompanyCredit = StoreApiComponents["schemas"]["StoreCompanyCredit"]

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ company_credit: StoreCompanyCredit | null }>
) {
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "any",
    requireActiveCompany: false,
  })
  const credit = await getCompanyNetTerms(req.scope, membership.company_id)

  res.status(200).json({
    company_credit: credit
      ? { status: credit.status, terms_days: credit.terms_days }
      : null,
  })
}
