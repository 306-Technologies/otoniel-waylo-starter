import type { SourceProduct } from "./types"
import { shown } from "./values"

export const MAX_VARIANTS = 1000
export const MAX_OPTIONS = 10

export function checkProduct(product: SourceProduct): string | null {
  if (!product.title) {
    return "The product has no title"
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(product.handle)) {
    return `The handle "${shown(product.handle)}" can only contain lower-case letters, digits and dashes`
  }
  if (!product.variants.length) {
    return "The product has no variants"
  }
  if (product.variants.length > MAX_VARIANTS) {
    return `The product has more than ${MAX_VARIANTS} variants`
  }
  if (product.options.length > MAX_OPTIONS) {
    return `The product has more than ${MAX_OPTIONS} options`
  }

  const optionTitles = new Set(product.options.map(({ title }) => title.toLowerCase()))
  if (optionTitles.size !== product.options.length) {
    return "Two options have the same name"
  }

  const combinations = new Set<string>()
  const skus = new Set<string>()
  for (const variant of product.variants) {
    for (const option of product.options) {
      if (!Object.prototype.hasOwnProperty.call(variant.options, option.title) || !variant.options[option.title]) {
        return `A variant has no value for the option "${shown(option.title)}"`
      }
    }
    const combination = product.options.map((option) => variant.options[option.title]).join("\u0000")
    if (combinations.has(combination)) {
      return `Two variants have the same options: ${shown(variant.title)}`
    }
    combinations.add(combination)
    if (variant.sku) {
      if (skus.has(variant.sku)) {
        return `The SKU "${shown(variant.sku)}" is used by two variants`
      }
      skus.add(variant.sku)
    }
  }
  return null
}
