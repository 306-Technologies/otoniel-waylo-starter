import { useMutation, useQueryClient } from "@tanstack/react-query"
import { companyEmployeesApi } from "./api"
import { companyEmployeeKeys } from "./query-keys"
import type { CompanyRole, SetSpendingLimit } from "./types"

function useInvalidate(companyId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: companyEmployeeKeys.company(companyId) })
}

export function useAddEmployee(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: (body: { customer_id: string; role?: CompanyRole }) =>
      companyEmployeesApi.add(companyId, body),
    onSuccess: invalidate,
  })
}

export function useUpdateEmployeeRole(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: CompanyRole }) =>
      companyEmployeesApi.updateRole(companyId, id, role),
    onSuccess: invalidate,
  })
}

export function useRemoveEmployee(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: (id: string) => companyEmployeesApi.remove(companyId, id),
    onSuccess: invalidate,
  })
}

export function useSetSpendingLimit(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: SetSpendingLimit }) =>
      companyEmployeesApi.setSpendingLimit(companyId, id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteSpendingLimit(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: ({ id, currencyCode }: { id: string; currencyCode: string }) =>
      companyEmployeesApi.deleteSpendingLimit(companyId, id, currencyCode),
    onSuccess: invalidate,
  })
}
