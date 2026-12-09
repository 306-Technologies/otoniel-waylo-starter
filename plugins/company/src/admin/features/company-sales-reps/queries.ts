import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { companySalesRepsApi } from "./api"
import { companySalesRepKeys } from "./query-keys"

export function useCompanySalesReps(companyId: string) {
  return useQuery({
    queryKey: companySalesRepKeys.list(companyId),
    queryFn: () => companySalesRepsApi.list(companyId),
    placeholderData: keepPreviousData,
  })
}

export function useRegions() {
  return useQuery({
    queryKey: companySalesRepKeys.regions,
    queryFn: () => companySalesRepsApi.listRegions(),
  })
}

export function useUserSearch(q: string) {
  return useQuery({
    queryKey: companySalesRepKeys.userSearch(q),
    queryFn: () => companySalesRepsApi.searchUsers(q),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  })
}

// Only a company's own sales reps can start orders for its buyers. The
// server enforces it; this only hides the action from everyone else.
export function useIsCompanySalesRep(companyId: string): boolean {
  const me = useQuery({
    queryKey: companySalesRepKeys.me,
    queryFn: () => companySalesRepsApi.me(),
  })
  const reps = useCompanySalesReps(companyId)
  const userId = me.data?.user.id

  return Boolean(
    userId && reps.data?.sales_reps.some((rep) => rep.user_id === userId)
  )
}
