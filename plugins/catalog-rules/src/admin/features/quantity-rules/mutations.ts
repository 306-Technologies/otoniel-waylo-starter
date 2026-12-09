import { useMutation, useQueryClient } from "@tanstack/react-query"
import { quantityRulesApi } from "./api"
import { quantityRuleKeys } from "./query-keys"
import type { RuleTarget, UpsertQuantityRule } from "./types"

const targetKey = (target: RuleTarget) =>
  target.kind === "variant" ? quantityRuleKeys.variant(target.variantId) : quantityRuleKeys.product(target.productId)

export function useSaveQuantityRule(target: RuleTarget) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UpsertQuantityRule) => quantityRulesApi.upsert(target, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: targetKey(target) }),
  })
}

export function useDeleteQuantityRule(target: RuleTarget) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => quantityRulesApi.remove(target),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: targetKey(target) }),
  })
}
