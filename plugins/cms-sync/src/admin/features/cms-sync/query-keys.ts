import type { ListItemsQuery } from "./types"

export const cmsSyncKeys = {
  all: ["cms-sync"] as const,
  status: () => [...cmsSyncKeys.all, "status"] as const,
  items: () => [...cmsSyncKeys.all, "items"] as const,
  itemList: (query: ListItemsQuery) => [...cmsSyncKeys.items(), query] as const,
}
