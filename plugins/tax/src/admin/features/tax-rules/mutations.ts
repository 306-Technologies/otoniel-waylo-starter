import { useMutation, useQueryClient } from "@tanstack/react-query"
import { taxRulesApi } from "./api"
import { taxRuleKeys } from "./query-keys"
import { withPriority } from "./schemas/tax-rule-form.schema"
import type { CreateTaxRule, TaxRule, TaxRuleFields } from "./types"

export function useSaveTaxRule(taxRegionId: string, ruleId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (fields: TaxRuleFields) =>
      ruleId
        ? taxRulesApi.update(ruleId, fields)
        : taxRulesApi.create({ ...fields, tax_region_id: taxRegionId } satisfies CreateTaxRule),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: taxRuleKeys.all }),
  })
}

export function useDeleteTaxRule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => taxRulesApi.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: taxRuleKeys.all }),
  })
}

// Saves a new display order as priorities 0, 1, 2… Only rules whose priority changes are sent,
// one at a time, so a failure part way leaves the rules saved so far in their new places.
export function useReorderTaxRules() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (ordered: TaxRule[]) => {
      for (const [index, rule] of ordered.entries()) {
        if (rule.priority !== index) {
          await taxRulesApi.update(rule.id, withPriority(rule, index))
        }
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: taxRuleKeys.all }),
  })
}
