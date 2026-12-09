// Where a slot sits. One storefront component per placement sends that placement's context.
export const SLOT_PLACEMENTS = [
  "header",
  "search",
  "category",
  "product",
  "home",
  "cart",
  "quick_order",
  "account",
] as const

export type SlotPlacement = (typeof SLOT_PLACEMENTS)[number]

// What every slot sends. The buyer identity token, when there is one, lets Waylo AI tailor results to the buyer's
// company without the storefront passing personal data.
export type BaseSlotContext = {
  locale: string
  country_code: string
  buyer_identity_token: string | null
}

type NoContext = Record<never, never>

// What each placement adds to the base context.
export type SlotContextMap = {
  header: NoContext
  search: { query: string }
  category: { category_id: string }
  product: { product_id: string }
  home: NoContext
  cart: { cart_id: string | null; variant_ids: string[] }
  quick_order: { skus: string[] }
  account: NoContext
}

export type SlotRequest<P extends SlotPlacement = SlotPlacement> = {
  [K in P]: SlotContextMap[K] & { placement: K }
}[P]

export type SlotContext<P extends SlotPlacement = SlotPlacement> = BaseSlotContext & SlotRequest<P>

// What a slot renders: product IDs (the storefront loads their prices and stock itself, so a buyer only sees their
// own prices) and references to content, never prices or HTML.
export type SlotRender = {
  title: string | null
  product_ids: string[]
  content_refs: string[]
  tracking_id: string
}

export type SlotEvent =
  | { type: "impression"; placement: SlotPlacement; tracking_id: string; product_ids: string[] }
  | { type: "click"; placement: SlotPlacement; tracking_id: string; product_id: string }
  | { type: "add_to_cart"; placement: SlotPlacement; tracking_id: string; product_id: string; quantity: number }

// What the storefront shows for a slot.
export type SlotState =
  | { status: "setup" }
  | { status: "ready"; render: SlotRender }
  | { status: "error"; reason: "invalid_key" | "unavailable" | "timeout" }
