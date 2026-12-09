import { useMutation, useQueryClient } from "@tanstack/react-query"
import { automationsApi } from "./api"
import { automationKeys } from "./query-keys"
import type { CreateAutomation, UpdateAutomation } from "./types"

export function useCreateAutomation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateAutomation) => automationsApi.create(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: automationKeys.lists() }),
  })
}

export function useUpdateAutomation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateAutomation) => automationsApi.update(id, body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: automationKeys.lists() }),
        queryClient.invalidateQueries({ queryKey: automationKeys.detail(id) }),
      ])
    },
  })
}

export function useDeleteAutomation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => automationsApi.delete(id),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: automationKeys.detail(id) })
      await queryClient.invalidateQueries({ queryKey: automationKeys.lists() })
    },
  })
}

export function useSendTestAutomation(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => automationsApi.sendTest(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: automationKeys.deliveries(id) }),
  })
}

export function useRetryDelivery(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (deliveryId: string) => automationsApi.retryDelivery(id, deliveryId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: automationKeys.deliveries(id) }),
  })
}

export function useRotateSecret(id: string) {
  return useMutation({
    mutationFn: (actionId: string) => automationsApi.rotateSecret(id, actionId),
  })
}
