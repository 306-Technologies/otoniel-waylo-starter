import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { COMPANY_MODULE } from "../../../../../modules/company"
import type CompanyModuleService from "../../../../../modules/company/service"
import type { SetCompanyCredit } from "../../../../../schemas/credit"
import { deleteCompanyCreditWorkflow } from "../../../../../workflows/delete-company-credit"
import { setCompanyCreditWorkflow } from "../../../../../workflows/set-company-credit"
import {
  readCompanyCredit,
  toCompanyCredit,
  type CompanyCreditResponse,
} from "../../../../projections/company-credit"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ company_credit: CompanyCreditResponse | null }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  await companies.retrieveCompany(req.params.id, { select: ["id"] })

  res.status(200).json({
    company_credit: await readCompanyCredit(req.scope, req.params.id),
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<SetCompanyCredit>,
  res: MedusaResponse<{ company_credit: CompanyCreditResponse }>
) {
  const { result } = await setCompanyCreditWorkflow(req.scope).run({
    input: { company_id: req.params.id, ...req.validatedBody },
  })

  res.status(200).json({ company_credit: toCompanyCredit(result) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "company_credit"; deleted: true }>
) {
  const { result } = await deleteCompanyCreditWorkflow(req.scope).run({
    input: { company_id: req.params.id },
  })

  res.status(200).json({ id: result.id, object: "company_credit", deleted: true })
}
