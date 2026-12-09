import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { netContentApi } from "./api"
import type { UpsertVariantMeasure } from "./types"

export const netContentKeys = {
  all: ["net-content"] as const,
  variant: (variantId: string) => [...netContentKeys.all, "variant", variantId] as const,
}

// The tax rule form lists products by the net content they have.
const invalidate = (queryClient: ReturnType<typeof useQueryClient>, variantId: string) =>
  Promise.all([
    queryClient.invalidateQueries({ queryKey: netContentKeys.variant(variantId) }),
    queryClient.invalidateQueries({ queryKey: ["tax-rule-targets"] }),
  ])

export function useVariantNetContent(variantId: string) {
  return useQuery({ queryKey: netContentKeys.variant(variantId), queryFn: () => netContentApi.retrieve(variantId) })
}

export function useSaveNetContent(variantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpsertVariantMeasure) => netContentApi.upsert(variantId, body),
    onSuccess: () => invalidate(queryClient, variantId),
  })
}

export function useDeleteNetContent(variantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => netContentApi.remove(variantId),
    onSuccess: () => invalidate(queryClient, variantId),
  })
}
