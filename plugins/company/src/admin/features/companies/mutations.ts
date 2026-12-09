import { useMutation, useQueryClient } from "@tanstack/react-query"
import { companiesApi } from "./api"
import { companyKeys } from "./query-keys"
import type { CreateCompanyBody, UpdateCompanyBody } from "./types"

export function useCreateCompany() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: CreateCompanyBody) => companiesApi.create(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: companyKeys.lists() }),
  })
}

export function useUpdateCompany(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (body: UpdateCompanyBody) => companiesApi.update(id, body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: companyKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: companyKeys.detail(id) }),
      ])
    },
  })
}

export function useDeleteCompany(id: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () => companiesApi.delete(id),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: companyKeys.detail(id) })
      await queryClient.invalidateQueries({ queryKey: companyKeys.lists() })
    },
  })
}
