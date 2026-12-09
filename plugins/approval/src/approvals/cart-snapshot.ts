import { createHash } from "node:crypto"
import type { BigNumberValue } from "@medusajs/framework/types"
import { MathBN } from "@medusajs/framework/utils"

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
  "phone",
] as const

type SnapshotAddress = Partial<
  Record<(typeof ADDRESS_FIELDS)[number], string | null>
>

export type SnapshotCart = {
  id: string
  customer_id: string | null
  email?: string | null
  shipping_address?: SnapshotAddress | null
  billing_address?: SnapshotAddress | null
  currency_code: string
  total: BigNumberValue | null
  items: {
    variant_id: string | null
    quantity: BigNumberValue
    unit_price: BigNumberValue
  }[]
  promotions: { code: string | null }[]
  shipping_methods: {
    shipping_option_id: string | null
    amount: BigNumberValue
  }[]
}

// Fields to read a SnapshotCart with query.graph.
export const snapshotCartFields = [
  "id",
  "customer_id",
  "email",
  ...ADDRESS_FIELDS.map((field) => `shipping_address.${field}`),
  ...ADDRESS_FIELDS.map((field) => `billing_address.${field}`),
  "currency_code",
  "total",
  "items.variant_id",
  "items.quantity",
  "items.unit_price",
  "promotions.code",
  "shipping_methods.shipping_option_id",
  "shipping_methods.amount",
]

const addressKey = (address: SnapshotAddress | null | undefined) =>
  address ? ADDRESS_FIELDS.map((field) => address[field] ?? "") : null

const amount = (value: BigNumberValue | null) =>
  MathBN.convert(value ?? 0).toString()

// Everything checkout depends on (ADR 0005): customer, delivery and billing
// addresses, lines, promotions, shipping and total. Order-independent, so reading the cart twice gives
// the same hash.
export function cartSnapshotHash(cart: SnapshotCart): string {
  const snapshot = {
    customer_id: cart.customer_id,
    email: cart.email ?? null,
    shipping_address: addressKey(cart.shipping_address),
    billing_address: addressKey(cart.billing_address),
    currency_code: cart.currency_code,
    total: amount(cart.total),
    items: cart.items
      .map((item) => [item.variant_id, amount(item.quantity), amount(item.unit_price)].join("|"))
      .sort(),
    promotions: cart.promotions.map((promotion) => promotion.code ?? "").sort(),
    shipping: cart.shipping_methods
      .map((method) => [method.shipping_option_id, amount(method.amount)].join("|"))
      .sort(),
  }

  return createHash("sha256").update(JSON.stringify(snapshot)).digest("hex")
}
