export const priceTierKeys = {
  all: ["price-tiers"] as const,
  variant: (variantId: string) => [...priceTierKeys.all, "variant", variantId] as const,
  priceLists: () => [...priceTierKeys.all, "price-lists"] as const,
  currencies: () => [...priceTierKeys.all, "currencies"] as const,
}
