import type { ListDeliveriesQuery, ListQuery } from "./types"

export const automationKeys = {
  all: ["automations"] as const,
  events: () => [...automationKeys.all, "events"] as const,
  lists: () => [...automationKeys.all, "list"] as const,
  list: (query: ListQuery) => [...automationKeys.lists(), query] as const,
  detail: (id: string) => [...automationKeys.all, "detail", id] as const,
  deliveries: (id: string) => [...automationKeys.all, "deliveries", id] as const,
  deliveryList: (id: string, query: ListDeliveriesQuery) => [...automationKeys.deliveries(id), query] as const,
}
