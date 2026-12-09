import { useMutation, useQueryClient } from "@tanstack/react-query"
import { cmsSyncApi } from "./api"
import { cmsSyncKeys } from "./query-keys"

export function useStartCmsSyncRun() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => cmsSyncApi.startRun(),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: cmsSyncKeys.all }),
  })
}

export function useRetryCmsSyncItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => cmsSyncApi.retryItem(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: cmsSyncKeys.all }),
  })
}
