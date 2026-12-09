import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { cmsSyncApi } from "./api"
import { cmsSyncKeys } from "./query-keys"
import type { ListItemsQuery } from "./types"

const POLL_MS = 5_000

// Polls while a full sync runs or items wait to be sent, so progress shows without a refresh.
export function useCmsSyncStatus() {
  return useQuery({
    queryKey: cmsSyncKeys.status(),
    queryFn: () => cmsSyncApi.status(),
    refetchInterval: (query) => {
      const status = query.state.data?.status
      if (!status) return false
      const busy =
        status.run?.status === "running" ||
        status.counts.pending > 0 ||
        status.counts.retrying > 0
      return busy ? POLL_MS : false
    },
  })
}

export function useCmsSyncItems(query: ListItemsQuery, poll: boolean) {
  return useQuery({
    queryKey: cmsSyncKeys.itemList(query),
    queryFn: () => cmsSyncApi.items(query),
    placeholderData: keepPreviousData,
    refetchInterval: poll ? POLL_MS : false,
  })
}
