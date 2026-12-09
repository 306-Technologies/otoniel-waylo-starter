import type { ListCompaniesQuery } from "./types"

export const companyKeys = {
  all: ["companies"] as const,
  lists: () => [...companyKeys.all, "list"] as const,
  list: (query: ListCompaniesQuery) => [...companyKeys.lists(), query] as const,
  detail: (id: string) => [...companyKeys.all, "detail", id] as const,
}
