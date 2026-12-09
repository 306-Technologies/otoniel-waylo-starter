import { useMutation, useQueryClient } from "@tanstack/react-query"
import { priceTiersApi } from "./api"
import { priceTierKeys } from "./query-keys"
import type { SetPriceTiers } from "./types"

export function useSetPriceTiers(variantId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: SetPriceTiers) => priceTiersApi.set(variantId, body),
    onSuccess: ({ price_tiers }) => {
      queryClient.setQueryData(priceTierKeys.variant(variantId), { price_tiers })
      return queryClient.invalidateQueries({ queryKey: ["price-lists"] })
    },
  })
}
