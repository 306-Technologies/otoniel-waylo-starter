import type { IProductModuleService, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules, ProductStatus } from "@medusajs/framework/utils"
import type { AdminApiComponents, StoreApiComponents } from "@waylo-commerce/types"
import { type AttributeForValue, storedFromRow, toAdminValue, toStoreValue } from "../../attributes/values"
import { PRODUCT_ATTRIBUTE_MODULE } from "../../modules/product-attribute"
import type ProductAttributeModuleService from "../../modules/product-attribute/service"

export type AdminProductAttributeValue = AdminApiComponents["schemas"]["AdminProductAttributeValue"]
export type StoreProductAttributeValue = StoreApiComponents["schemas"]["StoreProductAttributeValue"]

type ValueRow = Awaited<ReturnType<ProductAttributeModuleService["listProductAttributeValues"]>>[number]

type StoreProductRow = { id: string; status: string; sales_channels?: ({ id: string } | null)[] | null }

const service = (container: MedusaContainer) =>
  container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE)

const attributeOf = (row: ValueRow): AttributeForValue => ({
  label: row.attribute.label,
  type: row.attribute.type,
  options: (row.attribute.options ?? []).map((option) => ({ id: option.id, value: option.value, rank: option.rank })),
})

const listValueRows = (container: MedusaContainer, productId: string) =>
  service(container).listProductAttributeValues(
    { product_id: productId },
    { relations: ["attribute", "attribute.options"] }
  )

export async function listAdminProductAttributeValues(
  container: MedusaContainer,
  productId: string
): Promise<AdminProductAttributeValue[]> {
  const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const [[product], rows] = await Promise.all([
    products.listProducts({ id: productId }, { select: ["id"] }),
    listValueRows(container, productId),
  ])
  if (!product) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product with id ${productId} was not found`)
  }
  return rows.flatMap((row) => {
    const value = toAdminValue(attributeOf(row), storedFromRow(row))
    return value === null
      ? []
      : [
          {
            id: row.id,
            product_id: row.product_id,
            attribute_id: row.attribute.id,
            value,
            created_at: new Date(row.created_at).toISOString(),
            updated_at: new Date(row.updated_at).toISOString(),
          },
        ]
  })
}

// Only published products in one of the publishable key's sales channels, as
// Medusa's own store product routes do.
export async function listStoreProductAttributeValues(
  container: MedusaContainer,
  productId: string,
  salesChannelIds: string[]
): Promise<StoreProductAttributeValue[]> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: ["id", "status", "sales_channels.id"],
    filters: { id: productId },
  })
  const [product]: StoreProductRow[] = data
  const inChannel = (product?.sales_channels ?? []).some(
    (channel) => !!channel && salesChannelIds.includes(channel.id)
  )
  if (!product || product.status !== ProductStatus.PUBLISHED || !inChannel) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product with id ${productId} was not found`)
  }

  const rows = await listValueRows(container, productId)
  return rows
    .filter((row) => row.attribute.is_visible)
    .sort((a, b) => a.attribute.rank - b.attribute.rank || a.attribute.label.localeCompare(b.attribute.label))
    .flatMap((row) => {
      const value = toStoreValue(attributeOf(row), storedFromRow(row))
      return value === null
        ? []
        : [
            {
              handle: row.attribute.handle,
              label: row.attribute.label,
              type: row.attribute.type,
              unit: row.attribute.unit,
              value,
            },
          ]
    })
}
