import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, ProductStatus } from "@medusajs/framework/utils"
import { QUANTITY_RULE_MODULE } from "../modules/order-rule"
import type QuantityRuleModuleService from "../modules/order-rule/service"
import { effectiveRules, type QuantityRuleLimits, type QuantityRuleSource } from "./quantities"

export type StoredQuantityRule = QuantityRuleLimits & { id: string; created_at: Date | string; updated_at: Date | string }

export type EffectiveQuantityRule = { rule: StoredQuantityRule; source: QuantityRuleSource }

type VariantRow = { id: string; product_id?: string | null; product?: { status?: string | null } | null }

// The rule each variant follows (its own, else its product's), keyed by
// variant id. Variants that don't exist or have no rule are left out;
// with `publishedOnly`, so are variants of products that aren't published.
export async function loadEffectiveRules(
  container: MedusaContainer,
  variantIds: string[],
  { publishedOnly = false }: { publishedOnly?: boolean } = {}
): Promise<Map<string, EffectiveQuantityRule>> {
  if (!variantIds.length) {
    return new Map()
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product_variant",
    fields: ["id", "product_id", "product.status"],
    filters: { id: variantIds },
  })
  const variants = (data as VariantRow[])
    .filter((variant) => !publishedOnly || variant.product?.status === ProductStatus.PUBLISHED)
    .map((variant) => ({ id: variant.id, product_id: variant.product_id ?? null }))
  if (!variants.length) {
    return new Map()
  }

  const productIds = [...new Set(variants.flatMap((variant) => (variant.product_id ? [variant.product_id] : [])))]
  const service = container.resolve<QuantityRuleModuleService>(QUANTITY_RULE_MODULE)
  const [variantRules, productRules] = await Promise.all([
    service.listQuantityRules({ variant_id: variants.map((variant) => variant.id) }),
    productIds.length ? service.listProductQuantityRules({ product_id: productIds }) : [],
  ])

  return effectiveRules<StoredQuantityRule>(
    variants,
    new Map(variantRules.map((rule) => [rule.variant_id, rule])),
    new Map(productRules.map((rule) => [rule.product_id, rule]))
  )
}
