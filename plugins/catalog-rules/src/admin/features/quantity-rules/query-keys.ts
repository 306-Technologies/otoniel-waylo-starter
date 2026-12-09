export const quantityRuleKeys = {
  all: ["quantity-rules"] as const,
  variant: (variantId: string) => [...quantityRuleKeys.all, "variant", variantId] as const,
  product: (productId: string) => [...quantityRuleKeys.all, "product", productId] as const,
}
