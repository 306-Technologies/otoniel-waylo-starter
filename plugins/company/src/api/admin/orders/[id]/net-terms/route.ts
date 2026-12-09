import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { readNetTermsOrder, type NetTermsOrderResponse } from "../../../../projections/net-terms-order"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ net_terms_order: NetTermsOrderResponse | null }>,
) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id"],
    filters: { id: req.params.id },
  })
  if (!data.length) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Order with id: ${req.params.id} was not found`)
  }

  res.status(200).json({
    net_terms_order: await readNetTermsOrder(req.scope, req.params.id),
  })
}
