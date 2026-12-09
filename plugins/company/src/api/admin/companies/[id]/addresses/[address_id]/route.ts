import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { UpdateCompanyAddress } from "../../../../../../schemas/addresses"
import { deleteCompanyAddressWorkflow } from "../../../../../../workflows/delete-company-address"
import { updateCompanyAddressWorkflow } from "../../../../../../workflows/update-company-address"
import {
  toCompanyAddress,
  type CompanyAddressResponse,
} from "../../../../../projections/company-address"

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateCompanyAddress>,
  res: MedusaResponse<{ address: CompanyAddressResponse }>
) {
  const { result } = await updateCompanyAddressWorkflow(req.scope).run({
    input: {
      company_id: req.params.id,
      address_id: req.params.address_id,
      update: req.validatedBody,
    },
  })

  res.status(200).json({ address: toCompanyAddress(result) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "company_address"; deleted: true }>
) {
  const { result } = await deleteCompanyAddressWorkflow(req.scope).run({
    input: { company_id: req.params.id, address_id: req.params.address_id },
  })

  res
    .status(200)
    .json({ id: result.id, object: "company_address", deleted: true })
}
