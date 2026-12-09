import { useMutation, useQueryClient } from "@tanstack/react-query"
import { companyAddressesApi } from "./api"
import { companyAddressKeys } from "./query-keys"
import type { CreateAddressBody, UpdateAddressBody } from "./types"

// Setting a default changes other addresses too, so every mutation refetches
// the whole list.
function useInvalidate(companyId: string) {
  const queryClient = useQueryClient()
  return () =>
    queryClient.invalidateQueries({ queryKey: companyAddressKeys.list(companyId) })
}

export function useCreateCompanyAddress(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: (body: CreateAddressBody) =>
      companyAddressesApi.create(companyId, body),
    onSuccess: invalidate,
  })
}

export function useUpdateCompanyAddress(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateAddressBody }) =>
      companyAddressesApi.update(companyId, id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteCompanyAddress(companyId: string) {
  const invalidate = useInvalidate(companyId)
  return useMutation({
    mutationFn: (id: string) => companyAddressesApi.delete(companyId, id),
    onSuccess: invalidate,
  })
}
