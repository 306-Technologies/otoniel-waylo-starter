import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { automationsApi } from "./api"
import { automationKeys } from "./query-keys"
import type { ListDeliveriesQuery, ListQuery } from "./types"

export function useAutomationEvents() {
  return useQuery({
    queryKey: automationKeys.events(),
    queryFn: () => automationsApi.events(),
    staleTime: Infinity,
  })
}

export function useAutomations(query: ListQuery) {
  return useQuery({
    queryKey: automationKeys.list(query),
    queryFn: () => automationsApi.list(query),
    placeholderData: keepPreviousData,
  })
}

export function useAutomation(id: string) {
  return useQuery({
    queryKey: automationKeys.detail(id),
    queryFn: () => automationsApi.retrieve(id),
  })
}

export function useAutomationDeliveries(id: string, query: ListDeliveriesQuery) {
  return useQuery({
    queryKey: automationKeys.deliveryList(id, query),
    queryFn: () => automationsApi.deliveries(id, query),
    placeholderData: keepPreviousData,
  })
}
