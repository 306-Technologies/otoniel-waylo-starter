import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type { AdminApiComponents, StoreApiComponents } from "@waylo-commerce/types"
import { PRODUCT_ATTRIBUTE_MODULE } from "../../modules/product-attribute"
import type ProductAttributeModuleService from "../../modules/product-attribute/service"

export type ProductAttribute = AdminApiComponents["schemas"]["ProductAttribute"]
export type ProductAttributeOption = AdminApiComponents["schemas"]["ProductAttributeOption"]
export type StoreProductAttribute = StoreApiComponents["schemas"]["StoreProductAttribute"]

// Also the fields `?order=` accepts on the list route.
export const productAttributeFields = [
  "id",
  "handle",
  "label",
  "type",
  "unit",
  "is_filterable",
  "is_visible",
  "rank",
  "created_at",
  "updated_at",
]

type AttributeRow = Awaited<ReturnType<ProductAttributeModuleService["listProductAttributes"]>>[number]
type OptionRow = Awaited<ReturnType<ProductAttributeModuleService["listProductAttributeOptions"]>>[number]

const service = (container: MedusaContainer) =>
  container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE)

const byRank = <T extends { rank: number; value: string }>(options: T[]): T[] =>
  [...options].sort((a, b) => a.rank - b.rank || a.value.localeCompare(b.value))

const toOption = (row: OptionRow, attributeId: string): ProductAttributeOption => ({
  id: row.id,
  attribute_id: attributeId,
  value: row.value,
  rank: row.rank,
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

const toProductAttribute = (row: AttributeRow): ProductAttribute => ({
  id: row.id,
  handle: row.handle,
  label: row.label,
  type: row.type,
  unit: row.unit,
  is_filterable: row.is_filterable,
  is_visible: row.is_visible,
  rank: row.rank,
  options: byRank(row.options ?? []).map((option) => toOption(option, row.id)),
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

const escapeLike = (text: string) => text.replace(/[\\%_]/g, (char) => `\\${char}`)

export async function listProductAttributes(
  container: MedusaContainer,
  filters: { q?: string; is_filterable?: boolean },
  pagination: { skip: number; take?: number; order?: Record<string, string> }
): Promise<{ product_attributes: ProductAttribute[]; count: number }> {
  const q = filters.q?.trim()
  const pattern = q ? `%${escapeLike(q)}%` : null
  const [rows, count] = await service(container).listAndCountProductAttributes(
    {
      ...(filters.is_filterable === undefined ? {} : { is_filterable: filters.is_filterable }),
      ...(pattern ? { $or: [{ label: { $ilike: pattern } }, { handle: { $ilike: pattern } }] } : {}),
    },
    {
      relations: ["options"],
      skip: pagination.skip,
      take: pagination.take,
      order: pagination.order ?? { rank: "ASC", label: "ASC" },
    }
  )
  return { product_attributes: rows.map(toProductAttribute), count }
}

export async function retrieveProductAttribute(container: MedusaContainer, id: string): Promise<ProductAttribute> {
  const [row] = await service(container).listProductAttributes({ id }, { relations: ["options"] })
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product attribute with id ${id} was not found`)
  }
  return toProductAttribute(row)
}

export async function retrieveProductAttributeOption(
  container: MedusaContainer,
  attributeId: string,
  optionId: string
): Promise<ProductAttributeOption> {
  const [row] = await service(container).listProductAttributeOptions({ id: optionId, attribute_id: attributeId })
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product attribute option with id ${optionId} was not found`)
  }
  return toOption(row, attributeId)
}

export async function listStoreProductAttributes(
  container: MedusaContainer,
  pagination: { skip: number; take?: number }
): Promise<{ product_attributes: StoreProductAttribute[]; count: number }> {
  const [rows, count] = await service(container).listAndCountProductAttributes(
    { is_filterable: true },
    { relations: ["options"], skip: pagination.skip, take: pagination.take, order: { rank: "ASC", label: "ASC" } }
  )
  return {
    product_attributes: rows.map((row) => ({
      handle: row.handle,
      label: row.label,
      type: row.type,
      unit: row.unit,
      rank: row.rank,
      options: byRank(row.options ?? []).map((option) => ({ value: option.value, rank: option.rank })),
    })),
    count,
  }
}
