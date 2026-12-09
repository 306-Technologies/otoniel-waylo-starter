import { sdk } from "../../lib/sdk"
import type {
  CmsSyncStatusResponse,
  ListItemsQuery,
  ListItemsResponse,
  RetryItemResponse,
  StartRunResponse,
} from "./types"

export const cmsSyncApi = {
  status: () => sdk.client.fetch<CmsSyncStatusResponse>("/admin/cms-sync"),
  startRun: () =>
    sdk.client.fetch<StartRunResponse>("/admin/cms-sync/runs", {
      method: "POST",
    }),
  items: (query: ListItemsQuery) =>
    sdk.client.fetch<ListItemsResponse>("/admin/cms-sync/items", { query }),
  retryItem: (id: string) =>
    sdk.client.fetch<RetryItemResponse>(
      `/admin/cms-sync/items/${encodeURIComponent(id)}/retry`,
      { method: "POST" },
    ),
}
