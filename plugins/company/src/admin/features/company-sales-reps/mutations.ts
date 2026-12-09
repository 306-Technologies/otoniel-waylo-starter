import { useMutation, useQueryClient } from "@tanstack/react-query"
import { companySalesRepsApi } from "./api"
import { companySalesRepKeys } from "./query-keys"
import type { CreateCompanyDraftOrder } from "./types"

function useInvalidate(companyId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: companySalesRepKeys.list(companyId) })
}

export function useAssignSalesRep(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: (userId: string) => companySalesRepsApi.assign(companyId, userId),
    onSuccess: invalidate,
  })
}

export function useRemoveSalesRep(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: (userId: string) => companySalesRepsApi.remove(companyId, userId),
    onSuccess: invalidate,
  })
}

export function useStartCompanyOrder(companyId: string) {
  return useMutation({
    mutationFn: (body: CreateCompanyDraftOrder) =>
      companySalesRepsApi.startOrder(companyId, body),
  })
}
