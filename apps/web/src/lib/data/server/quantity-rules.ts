import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import type { QuantityRule } from "@/types/quantity-rule"

const PAGE = 100

const listQuantityRules = async (variantIds: string[]): Promise<QuantityRule[]> => {
  const pages: string[][] = []
  for (let start = 0; start < variantIds.length; start += PAGE) {
    pages.push(variantIds.slice(start, start + PAGE))
  }
  const headers = await getAuthHeaders()
  const results = await Promise.all(
    pages.map((ids) =>
      sdk.client
        .fetch<{ quantity_rules: QuantityRule[] }>("/store/quantity-rules", {
          method: "GET",
          headers,
          query: { variant_id: ids },
        })
        .then(({ quantity_rules }) => quantity_rules)
    )
  )
  return results.flat()
}

/**
 * Sets `quantity_rule` on each variant, so quantity inputs start at the minimum and step by the
 * increment. A failed lookup leaves them unset; the cart still enforces the rules.
 */
export const attachQuantityRules = async <T extends { id: string }>(
  variants: T[]
): Promise<void> => {
  const ids = [...new Set(variants.map((variant) => variant.id))]
  if (!ids.length) return
  const rules = await listQuantityRules(ids).catch(() => [])
  const byVariant = new Map(rules.map((rule) => [rule.variant_id, rule]))
  for (const variant of variants) {
    Object.assign(variant, { quantity_rule: byVariant.get(variant.id) ?? null })
  }
}
