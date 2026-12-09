import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { StoreApiOperations } from "@waylo-commerce/types"
import { requireBuyerIdentityConfig } from "../../../../buyer-identity/config"
import { issueBuyerIdentityToken } from "../../../../buyer-identity/token"
import { getRequestMembership } from "../../../../membership/request-membership"

type Response =
  StoreApiOperations["storeCreateBuyerIdentityToken"]["responses"]["200"]["content"]["application/json"]

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<Response>,
) {
  const config = requireBuyerIdentityConfig()

  res.setHeader("Cache-Control", "no-store")
  res.status(200).json(
    issueBuyerIdentityToken(config, {
      customer_id: req.auth_context.actor_id,
      membership: getRequestMembership(req),
    }),
  )
}
