import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { COMPANY_MODULE } from "../../../../../modules/company"
import type CompanyModuleService from "../../../../../modules/company/service"
import type {
  CreateCompanyAddress,
  ListCompanyAddressesQuery,
} from "../../../../../schemas/addresses"
import { createCompanyAddressWorkflow } from "../../../../../workflows/create-company-address"
import {
  companyAddressFields,
  toCompanyAddress,
  type CompanyAddressResponse,
} from "../../../../projections/company-address"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListCompanyAddressesQuery>,
  res: MedusaResponse<{
    addresses: CompanyAddressResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const { skip = 0, take = 20, order } = req.queryConfig.pagination
  const { type } = req.validatedQuery
  // Not found for an unknown company, rather than an empty list.
  await companies.retrieveCompany(req.params.id, { select: ["id"] })
  const [addresses, count] = await companies.listAndCountCompanyAddresses(
    { company_id: req.params.id, ...(type ? { type } : {}) },
    { select: companyAddressFields, skip, take, order }
  )

  res.status(200).json({
    addresses: addresses.map(toCompanyAddress),
    count,
    limit: take,
    offset: skip,
  })
}

export async function POST(
  req: AuthenticatedMedusaRequest<CreateCompanyAddress>,
  res: MedusaResponse<{ address: CompanyAddressResponse }>
) {
  const { result } = await createCompanyAddressWorkflow(req.scope).run({
    input: { company_id: req.params.id, address: req.validatedBody },
  })

  res.status(201).json({ address: toCompanyAddress(result) })
}
