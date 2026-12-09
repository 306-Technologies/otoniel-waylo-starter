import { useQuery } from "@tanstack/react-query"
import { priceTiersApi } from "./api"
import { priceTierKeys } from "./query-keys"

export function useVariantPriceTiers(variantId: string) {
  return useQuery({ queryKey: priceTierKeys.variant(variantId), queryFn: () => priceTiersApi.list(variantId) })
}

export function usePriceListOptions() {
  return useQuery({ queryKey: priceTierKeys.priceLists(), queryFn: priceTiersApi.priceLists })
}

export function useStoreCurrencies() {
  return useQuery({ queryKey: priceTierKeys.currencies(), queryFn: priceTiersApi.currencies })
}
