import type { IProductModuleService, MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { TAX_RULE_MODULE } from "../../modules/tax-rule"
import type TaxRuleModuleService from "../../modules/tax-rule/service"
import type { TaxMeasure } from "../../tax/types"

export type VariantMeasure = AdminApiComponents["schemas"]["VariantMeasure"]
export type TaxRuleProduct = AdminApiComponents["schemas"]["TaxRuleProduct"]

type VariantMeasureRow = Awaited<ReturnType<TaxRuleModuleService["listVariantMeasures"]>>[number]

const numberOrNull = (value: unknown) => (value === null || value === undefined ? null : Number(value))

const toVariantMeasure = (row: VariantMeasureRow): VariantMeasure => ({
  id: row.id,
  variant_id: row.variant_id,
  net_weight: numberOrNull(row.net_weight),
  net_volume: numberOrNull(row.net_volume),
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

const service = (container: MedusaContainer) => container.resolve<TaxRuleModuleService>(TAX_RULE_MODULE)

export async function retrieveVariantMeasureForVariant(
  container: MedusaContainer,
  variantId: string
): Promise<VariantMeasure | null> {
  const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const [[variant], [row]] = await Promise.all([
    products.listProductVariants({ id: variantId }, { select: ["id"] }),
    service(container).listVariantMeasures({ variant_id: variantId }),
  ])
  if (!variant) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product variant with id ${variantId} was not found`)
  }
  return row ? toVariantMeasure(row) : null
}

export async function retrieveVariantMeasure(container: MedusaContainer, id: string): Promise<VariantMeasure> {
  const [row] = await service(container).listVariantMeasures({ id })
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Net content with id ${id} was not found`)
  }
  return toVariantMeasure(row)
}

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`)

// Products with at least one variant that has the measure, by title. Only ids
// are read before the paged product query.
export async function listProductsWithMeasure(
  container: MedusaContainer,
  filters: { measure: TaxMeasure; q?: string },
  pagination: { skip: number; take: number }
): Promise<{ products: TaxRuleProduct[]; count: number }> {
  const rows = await service(container).listVariantMeasures(
    filters.measure === "weight" ? { net_weight: { $gt: 0 } } : { net_volume: { $gt: 0 } },
    { select: ["variant_id"] }
  )
  const variantIds = [...new Set(rows.map((row) => row.variant_id))]
  if (!variantIds.length) {
    return { products: [], count: 0 }
  }
  const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const variants = await products.listProductVariants({ id: variantIds }, { select: ["product_id"] })
  const productIds = [...new Set(variants.map((variant) => variant.product_id).filter((id): id is string => !!id))]
  if (!productIds.length) {
    return { products: [], count: 0 }
  }
  const q = filters.q?.trim()
  const [found, count] = await products.listAndCountProducts(
    { id: productIds, ...(q ? { title: { $ilike: `%${escapeLike(q)}%` } } : {}) },
    { select: ["id", "title"], order: { title: "ASC" }, skip: pagination.skip, take: pagination.take }
  )
  return { products: found.map((product) => ({ id: product.id, title: product.title })), count }
}
