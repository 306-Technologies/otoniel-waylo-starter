import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { COMPANY_MODULE } from "../../../../modules/company"
import type CompanyModuleService from "../../../../modules/company/service"
import type { AdminUpdateCompany } from "../../../../schemas/companies"
import { deleteCompanyWorkflow } from "../../../../workflows/delete-company"
import { updateCompanyWorkflow } from "../../../../workflows/update-company"
import {
  adminCompanyFields,
  toAdminCompany,
  type AdminCompanyResponse,
} from "../../../projections/company"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ company: AdminCompanyResponse }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const company = await companies.retrieveCompany(req.params.id, {
    select: adminCompanyFields,
  })

  res.status(200).json({ company: toAdminCompany(company) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateCompany>,
  res: MedusaResponse<{ company: AdminCompanyResponse }>
) {
  const { result } = await updateCompanyWorkflow(req.scope).run({
    input: { id: req.params.id, update: req.validatedBody },
  })

  res.status(200).json({ company: toAdminCompany(result) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "company"; deleted: true }>
) {
  const { result } = await deleteCompanyWorkflow(req.scope).run({
    input: { id: req.params.id },
  })

  res.status(200).json({ id: result.id, object: "company", deleted: true })
}
