import type { WayloAiClient } from "./client.ts"
import { WayloAiKeyError, WayloAiUnavailableError } from "./errors.ts"
import type { SlotEvent, SlotPlacement } from "./slots.ts"

// Stand-in for Waylo AI until its mock package is available. Keys starting `wai_test_` work; `wai_test_down` acts
// like an outage; anything else is refused. Results are picked from the catalog the caller passes, the same for the
// same context.
export const MOCK_KEY_PREFIX = "wai_test_"

export type MockWayloAiOptions = {
  key: string
  catalog: () => Promise<string[]>
  onTrack?: (event: SlotEvent) => void
}

const TITLES: Record<SlotPlacement, string | null> = {
  header: null,
  search: "Popular with buyers like you",
  category: "Top picks in this category",
  product: "Often bought together",
  home: "Recommended for you",
  cart: "You might also need",
  quick_order: "Frequently reordered",
  account: "Picked for your company",
}

function hash(text: string): number {
  let value = 0
  for (const char of text) {
    value = (value * 31 + char.charCodeAt(0)) >>> 0
  }
  return value
}

export function createMockWayloAiClient({ key, catalog, onTrack }: MockWayloAiOptions): WayloAiClient {
  return {
    async render(context) {
      if (!key.startsWith(MOCK_KEY_PREFIX)) {
        throw new WayloAiKeyError()
      }
      if (key === `${MOCK_KEY_PREFIX}down`) {
        throw new WayloAiUnavailableError()
      }
      const ids = await catalog()
      const seed = hash(JSON.stringify({ ...context, buyer_identity_token: null }))
      const count = context.placement === "header" ? 0 : Math.min(4, ids.length)
      const start = ids.length ? seed % ids.length : 0
      return {
        title: TITLES[context.placement],
        product_ids: Array.from({ length: count }, (_, index) => ids[(start + index) % ids.length] as string),
        content_refs: context.placement === "header" ? [`banner:${seed % 3}`] : [],
        tracking_id: `mock_${seed.toString(36)}`,
      }
    },
    async track(event) {
      if (!key.startsWith(MOCK_KEY_PREFIX)) {
        throw new WayloAiKeyError()
      }
      onTrack?.(event)
    },
  }
}
