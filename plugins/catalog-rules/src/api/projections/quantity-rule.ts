import type { IProductModuleService, MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { QUANTITY_RULE_MODULE } from "../../modules/order-rule"
import type QuantityRuleModuleService from "../../modules/order-rule/service"
import { loadEffectiveRules, type StoredQuantityRule } from "../../quantity-rules/load-rules"
import type { QuantityRuleSource } from "../../quantity-rules/quantities"

export type QuantityRule = AdminApiComponents["schemas"]["QuantityRule"]
export type ProductQuantityRule = AdminApiComponents["schemas"]["ProductQuantityRule"]

type ProductQuantityRuleRow = Awaited<ReturnType<QuantityRuleModuleService["listProductQuantityRules"]>>[number]

const limits = (row: StoredQuantityRule) => ({
  sold_by: row.sold_by,
  min_quantity: row.min_quantity,
  increment: row.increment,
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

const toQuantityRule = (row: StoredQuantityRule, variantId: string, source: QuantityRuleSource): QuantityRule => ({
  id: row.id,
  variant_id: variantId,
  source,
  ...limits(row),
})

const toProductQuantityRule = (row: ProductQuantityRuleRow): ProductQuantityRule => ({
  id: row.id,
  product_id: row.product_id,
  ...limits(row),
})

const service = (container: MedusaContainer) => container.resolve<QuantityRuleModuleService>(QUANTITY_RULE_MODULE)

// The rule each variant follows, its own or its product's. Only variants of
// published products, so the store route can't be used to find drafts.
export async function listPublishedQuantityRules(container: MedusaContainer, variantIds: string[]): Promise<QuantityRule[]> {
  const rules = await loadEffectiveRules(container, variantIds, { publishedOnly: true })
  return [...rules]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([variantId, { rule, source }]) => toQuantityRule(rule, variantId, source))
}

// The variant's own rule only; the product's rule has its own route.
export async function retrieveVariantQuantityRule(container: MedusaContainer, variantId: string): Promise<QuantityRule | null> {
  const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const [[variant], [row]] = await Promise.all([
    products.listProductVariants({ id: variantId }, { select: ["id"] }),
    service(container).listQuantityRules({ variant_id: variantId }),
  ])
  if (!variant) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product variant with id ${variantId} was not found`)
  }
  return row ? toQuantityRule(row, row.variant_id, "variant") : null
}

export async function retrieveQuantityRule(container: MedusaContainer, id: string): Promise<QuantityRule> {
  const [row] = await service(container).listQuantityRules({ id })
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Quantity rule with id ${id} was not found`)
  }
  return toQuantityRule(row, row.variant_id, "variant")
}

export async function retrieveProductQuantityRuleOf(
  container: MedusaContainer,
  productId: string
): Promise<ProductQuantityRule | null> {
  const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const [[product], [row]] = await Promise.all([
    products.listProducts({ id: productId }, { select: ["id"] }),
    service(container).listProductQuantityRules({ product_id: productId }),
  ])
  if (!product) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product with id ${productId} was not found`)
  }
  return row ? toProductQuantityRule(row) : null
}

export async function retrieveProductQuantityRule(container: MedusaContainer, id: string): Promise<ProductQuantityRule> {
  const [row] = await service(container).listProductQuantityRules({ id })
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product quantity rule with id ${id} was not found`)
  }
  return toProductQuantityRule(row)
}
