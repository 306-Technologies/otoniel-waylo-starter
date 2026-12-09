import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { AccessUser } from "@waylo-commerce/types"
import type { ListAccessUsersQuery } from "../../../../schemas/access-control"
import { listAccessUsers } from "../../../projections/access-user"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListAccessUsersQuery>,
  res: MedusaResponse<{
    users: AccessUser[]
    count: number
    limit: number
    offset: number
  }>
) {
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { users, count } = await listAccessUsers(
    req.scope,
    {},
    { skip, take, order }
  )

  res.status(200).json({
    users,
    count,
    limit: take ?? users.length,
    offset: skip,
  })
}
