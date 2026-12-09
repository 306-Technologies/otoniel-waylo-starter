import { useMutation, useQueryClient } from "@tanstack/react-query"
import { importsApi } from "./api"
import { importKeys } from "./query-keys"
import type { ImportMapping, NewImport } from "./types"

function useRefreshImport(id: string) {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: importKeys.detail(id) }),
      queryClient.invalidateQueries({ queryKey: importKeys.lists() }),
    ])
}

export function useCreateImport() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NewImport) => importsApi.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: importKeys.lists() }),
  })
}

export function useUpdateImportMapping(id: string) {
  const refresh = useRefreshImport(id)
  return useMutation({
    mutationFn: (mapping: ImportMapping) => importsApi.updateMapping(id, mapping),
    onSuccess: refresh,
  })
}

// Refreshing the detail also refreshes its product lists, whose keys sit under it.
export function useRemoveImportProducts(id: string) {
  const refresh = useRefreshImport(id)
  return useMutation({ mutationFn: (ids: string[]) => importsApi.removeProducts(id, ids), onSuccess: refresh })
}

export function useConfirmImport(id: string) {
  const refresh = useRefreshImport(id)
  return useMutation({ mutationFn: () => importsApi.confirm(id), onSuccess: refresh })
}

export function useCancelImport(id: string) {
  const refresh = useRefreshImport(id)
  return useMutation({ mutationFn: () => importsApi.cancel(id), onSuccess: refresh })
}

export function useDeleteImport(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => importsApi.delete(id),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: importKeys.detail(id) })
      await queryClient.invalidateQueries({ queryKey: importKeys.lists() })
    },
  })
}
