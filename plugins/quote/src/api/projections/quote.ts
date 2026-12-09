import type {
  BigNumberInput,
  OrderPreviewDTO,
} from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"
import type {
  AdminApiComponents,
  StoreApiComponents,
} from "@waylo-commerce/types"

export type StoreQuoteResponse = StoreApiComponents["schemas"]["Quote"]
export type StoreQuotePreviewResponse =
  StoreApiComponents["schemas"]["QuotePreview"]
export type AdminQuoteResponse = AdminApiComponents["schemas"]["Quote"]

const quoteOwnFields = [
  "id",
  "status",
  "company_id",
  "customer_id",
  "cart_id",
  "draft_order_id",
  "order_change_id",
  "expires_at",
  "accepted_at",
  "created_at",
  "updated_at",
]

const draftOrderFields = [
  "draft_order.id",
  "draft_order.currency_code",
  "draft_order.display_id",
  "draft_order.region_id",
  "draft_order.status",
  "draft_order.version",
  "draft_order.summary",
  "draft_order.total",
  "draft_order.subtotal",
  "draft_order.tax_total",
  "draft_order.discount_total",
  "draft_order.discount_tax_total",
  "draft_order.original_total",
  "draft_order.original_tax_total",
  "draft_order.item_total",
  "draft_order.item_subtotal",
  "draft_order.item_tax_total",
  "draft_order.original_item_total",
  "draft_order.original_item_subtotal",
  "draft_order.original_item_tax_total",
  "draft_order.shipping_total",
  "draft_order.shipping_subtotal",
  "draft_order.shipping_tax_total",
  "draft_order.original_shipping_tax_total",
  "draft_order.original_shipping_subtotal",
  "draft_order.original_shipping_total",
  "draft_order.created_at",
  "draft_order.updated_at",
  "draft_order.items.*",
  "draft_order.items.tax_lines.*",
  "draft_order.items.adjustments.*",
  "draft_order.items.detail.*",
]

// The B2B Starter's field lists, which its storefront and admin screens read.
// The starter's customer.employee.company is replaced by the company link,
// since the employee link resolves only from the employee side.
export const storeQuoteFields = [
  ...quoteOwnFields,
  "customer.id",
  "customer.email",
  "customer.first_name",
  "customer.last_name",
  "company.id",
  "company.name",
  "messages.id",
  "messages.text",
  "messages.item_id",
  "messages.admin_id",
  "messages.customer_id",
  "messages.created_at",
  "messages.admin.id",
  "messages.admin.first_name",
  "messages.admin.last_name",
  "messages.customer.id",
  "messages.customer.first_name",
  "messages.customer.last_name",
  "cart.id",
  ...draftOrderFields,
  "draft_order.items.variant.id",
  "draft_order.items.variant.title",
  "draft_order.items.variant.sku",
  "draft_order.items.variant.options.value",
]

// The list route goes through validateAndTransformQuery, which allows at
// most three relation levels, so it leaves out variant options.
export const storeQuoteListFields = storeQuoteFields.filter(
  (field) => field !== "draft_order.items.variant.options.value"
)

export const adminQuoteFields = [
  ...quoteOwnFields,
  "customer.*",
  "company.id",
  "company.name",
  "messages.*",
  "messages.admin.*",
  "messages.customer.*",
  "cart.id",
  ...draftOrderFields,
  "draft_order.items.variant.*",
  "draft_order.items.variant.product.*",
  "order_change.actions.*",
]

type QuoteOrder = StoreApiComponents["schemas"]["QuoteOrder"]

const toNumber = (value: BigNumberInput | null | undefined): number =>
  MathBN.convert(value ?? 0).toNumber()

// Named fields only: previewOrderChange also returns the order change (with
// its internal note), transactions, and full action details, which buyers
// must not see. Big number values become numbers, as in the contract.
export function toQuoteOrderPreview(preview: OrderPreviewDTO): QuoteOrder {
  return {
    id: preview.id,
    display_id: preview.display_id,
    status: preview.status,
    currency_code: preview.currency_code,
    region_id: preview.region_id ?? null,
    version: preview.version,
    items: (preview.items ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle ?? null,
      thumbnail: item.thumbnail ?? null,
      product_id: item.product_id ?? null,
      product_title: item.product_title ?? null,
      variant_id: item.variant_id ?? null,
      variant_sku: item.variant_sku ?? null,
      variant_title: item.variant_title ?? null,
      quantity: toNumber(item.quantity),
      unit_price: toNumber(item.unit_price),
      subtotal: toNumber(item.subtotal),
      total: toNumber(item.total),
      detail: {
        quantity: toNumber(item.detail?.quantity),
        fulfilled_quantity: toNumber(item.detail?.fulfilled_quantity),
      },
      actions: (item.actions ?? []).map((action) => ({
        action: action.action,
      })),
    })),
    subtotal: toNumber(preview.subtotal),
    item_subtotal: toNumber(preview.item_subtotal),
    shipping_total: toNumber(preview.shipping_total),
    discount_total: toNumber(preview.discount_total),
    tax_total: toNumber(preview.tax_total),
    total: toNumber(preview.total),
  }
}
