import { useMutation, useQueryClient } from "@tanstack/react-query"
import { companyCreditApi } from "./api"
import { companyCreditKeys } from "./query-keys"
import type { SetCompanyCredit } from "./types"

function useInvalidate(companyId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: companyCreditKeys.detail(companyId) })
}

export function useSetCompanyCredit(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: (body: SetCompanyCredit) => companyCreditApi.set(companyId, body),
    onSuccess: invalidate,
  })
}

export function useRemoveCompanyCredit(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: () => companyCreditApi.remove(companyId),
    onSuccess: invalidate,
  })
}
