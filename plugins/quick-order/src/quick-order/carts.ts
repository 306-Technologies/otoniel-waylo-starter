import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

export type CustomerCart = {
  id: string
  region_id: string
  currency_code: string
  sales_channel_id: string
}

type CartRow = {
  id: string
  customer_id: string | null
  region_id: string | null
  currency_code: string
  sales_channel_id: string | null
  completed_at: Date | string | null
}

// Another customer's cart, or one already checked out, is 404 so its existence isn't revealed.
export async function retrieveCustomerCart(
  container: MedusaContainer,
  cartId: string,
  customerId: string
): Promise<CustomerCart> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart",
    fields: ["id", "customer_id", "region_id", "currency_code", "sales_channel_id", "completed_at"],
    filters: { id: cartId },
  })
  const [cart]: CartRow[] = data
  if (!cart || cart.customer_id !== customerId || cart.completed_at || !cart.region_id || !cart.sales_channel_id) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Cart with id ${cartId} was not found`)
  }
  return {
    id: cart.id,
    region_id: cart.region_id,
    currency_code: cart.currency_code,
    sales_channel_id: cart.sales_channel_id,
  }
}

type ProductChannelLink = { product_id: string }

export async function listSellableVariants(
  container: MedusaContainer,
  filters: { id: string[] } | { sku: string[] },
  salesChannelId: string
): Promise<SellableVariant[]> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "variant",
    fields: ["id", "sku", "title", "product.id", "product.title", "product.thumbnail", "product.status"],
    filters,
  })
  const variants: VariantRow[] = data
  const published = variants.filter((variant) => variant.product?.status === "published")
  if (!published.length) {
    return []
  }
  const { data: links } = await query.graph({
    entity: "product_sales_channel",
    fields: ["product_id"],
    filters: {
      product_id: [...new Set(published.map((variant) => variant.product?.id ?? ""))],
      sales_channel_id: salesChannelId,
    },
  })
  const channelLinks: ProductChannelLink[] = links
  const sold = new Set(channelLinks.map((link) => link.product_id))
  return published.flatMap((variant) =>
    variant.product && sold.has(variant.product.id)
      ? [
          {
            id: variant.id,
            sku: variant.sku,
            title: variant.title,
            product_id: variant.product.id,
            product_title: variant.product.title,
            thumbnail: variant.product.thumbnail,
          },
        ]
      : []
  )
}

type VariantRow = {
  id: string
  sku: string | null
  title: string | null
  product: { id: string; title: string; thumbnail: string | null; status: string } | null
}

export type SellableVariant = {
  id: string
  sku: string | null
  title: string | null
  product_id: string
  product_title: string
  thumbnail: string | null
}
