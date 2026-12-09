import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"

// Search runs on the server so the buyer's session reaches /store/search: a
// gated catalog answers guests without prices, or not at all.
export type SearchBody = Record<string, unknown>

export const searchStore = async (body: SearchBody): Promise<unknown> =>
  sdk.client.fetch<unknown>("/store/search", {
    method: "POST",
    body,
    headers: await getAuthHeaders(),
  })
