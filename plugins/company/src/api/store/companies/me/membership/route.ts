import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { StoreApiOperations } from "@waylo-commerce/types"
import { getRequestMembership } from "../../../../../membership/request-membership"
import { toMembershipResponse } from "../../../../projections/membership"

type Response =
  StoreApiOperations["storeGetMyMembership"]["responses"]["200"]["content"]["application/json"]

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<Response>,
) {
  const membership = getRequestMembership(req)

  res.status(200).json({
    membership: membership ? toMembershipResponse(membership) : null,
  })
}
