import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { assertCompanyPermission } from "../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../membership/request-membership"
import { COMPANY_MODULE } from "../../../../../modules/company"
import type CompanyModuleService from "../../../../../modules/company/service"
import type {
  CreateCompanyAddress,
  ListCompanyAddressesQuery,
} from "../../../../../schemas/addresses"
import { storeCreateCompanyAddressWorkflow } from "../../../../../workflows/store-company-addresses"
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
  // The route middleware already checked membership; this narrows it.
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "any",
    requireActiveCompany: false,
  })
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const { skip = 0, take = 20, order } = req.queryConfig.pagination
  const { type } = req.validatedQuery
  const [addresses, count] = await companies.listAndCountCompanyAddresses(
    { company_id: membership.company_id, ...(type ? { type } : {}) },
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
  const { result } = await storeCreateCompanyAddressWorkflow(req.scope).run({
    input: { customer_id: req.auth_context.actor_id, address: req.validatedBody },
  })

  res.status(201).json({ address: toCompanyAddress(result) })
}
