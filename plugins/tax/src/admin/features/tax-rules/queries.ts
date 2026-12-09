import { useQuery } from "@tanstack/react-query"
import { targetsApi, taxRulesApi } from "./api"
import { taxRuleKeys } from "./query-keys"
import type { TaxRuleMeasure } from "./types"

export function useTaxRules(taxRegionId: string) {
  return useQuery({ queryKey: taxRuleKeys.list(taxRegionId), queryFn: () => taxRulesApi.list(taxRegionId) })
}

export function useTaxRule(id: string) {
  return useQuery({ queryKey: taxRuleKeys.detail(id), queryFn: () => taxRulesApi.retrieve(id) })
}

export function useTaxRegionForRules(id: string) {
  return useQuery({ queryKey: taxRuleKeys.region(id), queryFn: () => targetsApi.taxRegion(id) })
}

export function useMeasuredProducts(measure: TaxRuleMeasure, enabled: boolean) {
  return useQuery({
    queryKey: taxRuleKeys.targets(`products-${measure}`),
    queryFn: () => targetsApi.productsWithMeasure(measure),
    enabled,
  })
}

export function useRuleTargets() {
  const productTypes = useQuery({ queryKey: taxRuleKeys.targets("types"), queryFn: targetsApi.productTypes })
  const categories = useQuery({ queryKey: taxRuleKeys.targets("categories"), queryFn: targetsApi.categories })
  const tags = useQuery({ queryKey: taxRuleKeys.targets("tags"), queryFn: targetsApi.tags })
  const currencies = useQuery({ queryKey: taxRuleKeys.targets("currencies"), queryFn: targetsApi.currencies })
  return {
    productTypes: productTypes.data ?? [],
    categories: categories.data ?? [],
    tags: tags.data ?? [],
    currencies: currencies.data ?? [],
    failed: {
      productTypes: productTypes.isError,
      categories: categories.isError,
      tags: tags.isError,
      currencies: currencies.isError,
    },
    currenciesReady: !currencies.isPending,
  }
}
