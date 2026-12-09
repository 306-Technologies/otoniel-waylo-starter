import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { UpdateCompanyAddress } from "../../../../../../schemas/addresses"
import {
  storeDeleteCompanyAddressWorkflow,
  storeUpdateCompanyAddressWorkflow,
} from "../../../../../../workflows/store-company-addresses"
import {
  toCompanyAddress,
  type CompanyAddressResponse,
} from "../../../../../projections/company-address"

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateCompanyAddress>,
  res: MedusaResponse<{ address: CompanyAddressResponse }>
) {
  const { result } = await storeUpdateCompanyAddressWorkflow(req.scope).run({
    input: {
      customer_id: req.auth_context.actor_id,
      address_id: req.params.id,
      update: req.validatedBody,
    },
  })

  res.status(200).json({ address: toCompanyAddress(result) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "company_address"; deleted: true }>
) {
  const { result } = await storeDeleteCompanyAddressWorkflow(req.scope).run({
    input: { customer_id: req.auth_context.actor_id, address_id: req.params.id },
  })

  res
    .status(200)
    .json({ id: result.id, object: "company_address", deleted: true })
}
