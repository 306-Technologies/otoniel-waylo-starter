import { sdk } from "../../lib/sdk"
import type { ProductQuantityRule, QuantityRule, RuleTarget, UpsertQuantityRule } from "./types"

const variantPath = (variantId: string) => `/admin/product-variants/${encodeURIComponent(variantId)}/quantity-rule`
const productPath = (productId: string) => `/admin/products/${encodeURIComponent(productId)}/quantity-rule`
const targetPath = (target: RuleTarget) =>
  target.kind === "variant" ? variantPath(target.variantId) : productPath(target.productId)

export const quantityRulesApi = {
  retrieve: (variantId: string) => sdk.client.fetch<{ quantity_rule: QuantityRule | null }>(variantPath(variantId)),
  retrieveForProduct: (productId: string) =>
    sdk.client.fetch<{ quantity_rule: ProductQuantityRule | null }>(productPath(productId)),
  upsert: (target: RuleTarget, body: UpsertQuantityRule) =>
    sdk.client.fetch<{ quantity_rule: QuantityRule | ProductQuantityRule }>(targetPath(target), {
      method: "POST",
      body,
    }),
  remove: (target: RuleTarget) => sdk.client.fetch(targetPath(target), { method: "DELETE" }),
}
