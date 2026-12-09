import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { AccessUser } from "@waylo-commerce/types"
import { retrieveAccessUser } from "../../../../projections/access-user"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ user: AccessUser }>
) {
  res.status(200).json({
    user: await retrieveAccessUser(req.scope, req.params.id),
  })
}
