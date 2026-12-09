import type { BigNumberValue } from "@medusajs/framework/types"
import type { InvoiceAddress } from "./address-lines"

export type AmountValue = BigNumberValue | null | undefined

export type InvoiceTaxLine = {
  code?: string | null
  rate: AmountValue
  description?: string | null
  total?: AmountValue
}

export type InvoiceOrderItem = {
  id: string
  title: string
  subtitle?: string | null
  variant_sku?: string | null
  quantity: AmountValue
  unit_price: AmountValue
  subtotal: AmountValue
  discount_subtotal?: AmountValue
  tax_lines?: InvoiceTaxLine[] | null
}

export type InvoiceShippingMethod = {
  id: string
  name: string
  subtotal: AmountValue
  discount_total?: AmountValue
  tax_lines?: InvoiceTaxLine[] | null
}

export type InvoicePaymentCollection = {
  status: string
  captured_amount?: AmountValue
  refunded_amount?: AmountValue
  payments?: { provider_id: string }[] | null
}

export type InvoiceOrder = {
  id: string
  display_id: number
  customer_id: string | null
  is_draft_order?: boolean | null
  currency_code: string
  email?: string | null
  metadata?: Record<string, unknown> | null
  customer?: { first_name?: string | null; last_name?: string | null; email?: string | null } | null
  company?: { id: string; name: string; tax_id?: string | null } | null
  billing_address?: InvoiceAddress | null
  shipping_address?: InvoiceAddress | null
  items?: InvoiceOrderItem[] | null
  shipping_methods?: InvoiceShippingMethod[] | null
  payment_collections?: InvoicePaymentCollection[] | null
  item_subtotal: AmountValue
  shipping_subtotal: AmountValue
  discount_subtotal: AmountValue
  credit_line_total?: AmountValue
  tax_total: AmountValue
  total: AmountValue
}

const ADDRESS_FIELDS = [
  "first_name",
  "last_name",
  "company",
  "address_1",
  "address_2",
  "city",
  "province",
  "postal_code",
  "country_code",
]

export const INVOICE_ORDER_FIELDS = [
  "id",
  "display_id",
  "customer_id",
  "is_draft_order",
  "currency_code",
  "email",
  "metadata",
  "customer.first_name",
  "customer.last_name",
  "customer.email",
  "company.id",
  "company.name",
  "company.tax_id",
  ...ADDRESS_FIELDS.map((field) => `billing_address.${field}`),
  ...ADDRESS_FIELDS.map((field) => `shipping_address.${field}`),
  "items.id",
  "items.title",
  "items.subtitle",
  "items.variant_sku",
  "items.quantity",
  "items.unit_price",
  "items.subtotal",
  "items.discount_subtotal",
  "items.tax_lines.code",
  "items.tax_lines.rate",
  "items.tax_lines.description",
  "shipping_methods.id",
  "shipping_methods.name",
  "shipping_methods.subtotal",
  "shipping_methods.discount_total",
  "shipping_methods.tax_lines.code",
  "shipping_methods.tax_lines.rate",
  "shipping_methods.tax_lines.description",
  "payment_collections.status",
  "payment_collections.captured_amount",
  "payment_collections.refunded_amount",
  "payment_collections.payments.provider_id",
  "item_subtotal",
  "shipping_subtotal",
  "discount_subtotal",
  "credit_line_total",
  "tax_total",
  "total",
]
