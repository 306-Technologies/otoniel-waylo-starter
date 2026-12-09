import "@tanstack/react-start/server-only"

import { resolveSlot, type WayloAiClient } from "@waylo-commerce/ai-slots/client"
import type { WayloAiKeyError } from "@waylo-commerce/ai-slots/errors"
import { createMockWayloAiClient } from "@waylo-commerce/ai-slots/mock"
import { SLOT_PLACEMENTS, type SlotEvent, type SlotRequest, type SlotState } from "@waylo-commerce/ai-slots/slots"
import type { HttpTypes } from "@medusajs/types"

import { getProductsById, listProducts } from "@/lib/data/server/products"
import { getRegion } from "@/lib/data/server/regions"

const SLOT_TIMEOUT_MS = 2500
const ALERT_EVERY_MS = 15 * 60 * 1000

export type AiSlotRequest = {
  countryCode: string
  slot: SlotRequest
}

export type AiSlotResult = {
  state: SlotState
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion | null
}

let lastAlertAt = 0

// A refused key is the merchant's to fix: log it for the ops alerts, and post to their alert webhook when one is
// set, at most once per 15 minutes per server.
async function alertMerchant(error: WayloAiKeyError): Promise<void> {
  const now = Date.now()
  if (now - lastAlertAt < ALERT_EVERY_MS) {
    return
  }
  lastAlertAt = now
  console.error(
    JSON.stringify({
      level: "error",
      scope: "ai-slots",
      event: "waylo_ai.key_rejected",
      tenant_id: process.env.TENANT_ID ?? null,
      message: error.message,
    })
  )
  const webhook = process.env.WAYLO_AI_ALERT_WEBHOOK_URL
  if (webhook) {
    await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: "Waylo AI refused the storefront's API key. Recommendations are off until the key is fixed.",
      }),
      signal: AbortSignal.timeout(3000),
    }).catch(() => undefined)
  }
}

function client(countryCode: string): (key: string) => WayloAiClient {
  return (key) =>
    createMockWayloAiClient({
      key,
      catalog: async () => {
        const { response } = await listProducts({ countryCode, queryParams: { limit: 24, fields: "id" } })
        return response.products.map(({ id }) => id)
      },
    })
}

const isPlacement = (value: string): boolean => SLOT_PLACEMENTS.some((placement) => placement === value)

export async function getAiSlot(request: AiSlotRequest): Promise<AiSlotResult> {
  if (!isPlacement(request.slot.placement)) {
    return { state: { status: "error", reason: "unavailable" }, products: [], region: null }
  }
  const key = process.env.WAYLO_AI_KEY
  const state = await resolveSlot({
    key,
    createClient: client(request.countryCode),
    context: {
      ...request.slot,
      locale: "en-US",
      country_code: request.countryCode,
      buyer_identity_token: null,
    },
    timeoutMs: SLOT_TIMEOUT_MS,
    onKeyError: (error) => void alertMerchant(error),
  })
  if (state.status !== "ready" || !state.render.product_ids.length) {
    return { state, products: [], region: null }
  }
  const region = await getRegion(request.countryCode)
  if (!region) {
    return { state, products: [], region: null }
  }
  const products = await getProductsById({ ids: state.render.product_ids, regionId: region.id }).catch(() => [])
  return { state, products, region }
}

export async function trackAiSlotEvent({ event, countryCode }: { event: SlotEvent; countryCode: string }) {
  const key = process.env.WAYLO_AI_KEY
  if (!key) {
    return
  }
  await client(countryCode)(key)
    .track(event)
    .catch(() => undefined)
}
