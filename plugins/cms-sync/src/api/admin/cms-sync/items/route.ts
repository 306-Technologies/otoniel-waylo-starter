import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { CmsSyncItem } from "@waylo-commerce/types"
import type { ListCmsSyncItemsQuery } from "../../../../schemas/cms-sync"
import { listCmsSyncItems } from "../../../projections/cms-sync"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListCmsSyncItemsQuery>,
  res: MedusaResponse<{
    items: CmsSyncItem[]
    count: number
    limit: number
    offset: number
  }>,
) {
  const { skip = 0, take } = req.queryConfig.pagination
  const status = req.validatedQuery.status
  const { items, count } = await listCmsSyncItems(
    req.scope,
    { status: status === undefined ? undefined : [status].flat() },
    { skip, take },
  )
  res
    .status(200)
    .json({ items, count, limit: take ?? items.length, offset: skip })
}
