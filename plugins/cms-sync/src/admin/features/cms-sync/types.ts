import type {
  AdminApiOperations,
  CmsSyncEntity,
  CmsSyncItem,
  CmsSyncItemStatus,
  CmsSyncRun,
  CmsSyncStatus,
} from "@waylo-commerce/types"

type Body<
  Operation extends keyof AdminApiOperations,
  Status extends number,
> = AdminApiOperations[Operation] extends {
  responses: Record<Status, { content: { "application/json": infer Json } }>
}
  ? Json
  : never

export type {
  CmsSyncEntity,
  CmsSyncItem,
  CmsSyncItemStatus,
  CmsSyncRun,
  CmsSyncStatus,
}

export type CmsSyncStatusResponse = Body<"getAdminCmsSync", 200>
export type StartRunResponse = Body<"startAdminCmsSyncRun", 201>
export type ListItemsResponse = Body<"listAdminCmsSyncItems", 200>
export type RetryItemResponse = Body<"retryAdminCmsSyncItem", 200>

export type ListItemsQuery = {
  limit: number
  offset: number
  status?: CmsSyncItemStatus[]
}
