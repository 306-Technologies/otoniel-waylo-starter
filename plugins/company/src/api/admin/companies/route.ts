import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type {
  AdminCreateCompany,
  AdminListCompaniesQuery,
} from "../../../schemas/companies"
import { createCompanyWorkflow } from "../../../workflows/create-company"
import {
  adminCompanyFields,
  toAdminCompany,
  type AdminCompanyResponse,
} from "../../projections/company"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, AdminListCompaniesQuery>,
  res: MedusaResponse<{
    companies: AdminCompanyResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  const { q, status } = req.validatedQuery
  const { skip = 0, take = 20, order } = req.queryConfig.pagination
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const [rows, count] = await companies.listAndCountCompanies(
    {
      ...(status ? { status } : {}),
      ...(q
        ? {
            $or: [
              { name: { $ilike: `%${q}%` } },
              { email: { $ilike: `%${q}%` } },
            ],
          }
        : {}),
    },
    { select: adminCompanyFields, skip, take, order }
  )

  res.status(200).json({
    companies: rows.map(toAdminCompany),
    count,
    limit: take,
    offset: skip,
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminCreateCompany>,
  res: MedusaResponse<{ company: AdminCompanyResponse }>
) {
  const { result } = await createCompanyWorkflow(req.scope).run({
    input: req.validatedBody,
  })

  res.status(201).json({ company: toAdminCompany(result) })
}
