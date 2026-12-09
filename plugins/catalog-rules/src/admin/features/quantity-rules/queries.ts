import { useQuery } from "@tanstack/react-query"
import { quantityRulesApi } from "./api"
import { quantityRuleKeys } from "./query-keys"

/** The variant's own rule only. */
export function useVariantQuantityRule(variantId: string) {
  return useQuery({ queryKey: quantityRuleKeys.variant(variantId), queryFn: () => quantityRulesApi.retrieve(variantId) })
}

/** The rule every variant of the product follows unless it has its own. */
export function useProductQuantityRule(productId: string) {
  return useQuery({
    queryKey: quantityRuleKeys.product(productId),
    queryFn: () => quantityRulesApi.retrieveForProduct(productId),
  })
}
