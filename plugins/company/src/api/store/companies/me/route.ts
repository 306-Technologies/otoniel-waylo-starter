import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { getRequestMembership } from "../../../../membership/request-membership"
import { COMPANY_MODULE } from "../../../../modules/company"
import type CompanyModuleService from "../../../../modules/company/service"
import type { StoreUpdateCompany } from "../../../../schemas/companies"
import { storeUpdateCompanyWorkflow } from "../../../../workflows/store-update-company"
import {
  adminCompanyFields,
  toStoreCompany,
  type StoreCompanyResponse,
} from "../../../projections/company"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ company: StoreCompanyResponse | null }>
) {
  const membership = getRequestMembership(req)

  if (!membership) {
    res.status(200).json({ company: null })
    return
  }

  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const company = await companies.retrieveCompany(membership.company_id, {
    select: adminCompanyFields,
  })

  res.status(200).json({ company: toStoreCompany(company) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<StoreUpdateCompany>,
  res: MedusaResponse<{ company: StoreCompanyResponse }>
) {
  const { result } = await storeUpdateCompanyWorkflow(req.scope).run({
    input: { customer_id: req.auth_context.actor_id, update: req.validatedBody },
  })

  res.status(200).json({ company: toStoreCompany(result) })
}
