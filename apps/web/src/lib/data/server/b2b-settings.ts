import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import type { StoreB2BSettings } from "@waylo-commerce/types"

export const DEFAULT_STORE_SETTINGS: StoreB2BSettings = {
  "catalog.visibility": "public",
  "catalog.mode": "commerce",
  "quote.enabled": true,
}

// Hints for what to show. The backend enforces every mode, so an unreachable
// settings route falls back to the defaults rather than failing the page.
export const retrieveStoreSettings = async (): Promise<StoreB2BSettings> =>
  sdk.client
    .fetch<{ settings: StoreB2BSettings }>("/store/b2b-settings", {
      method: "GET",
    })
    .then(({ settings }) => settings)
    .catch(() => DEFAULT_STORE_SETTINGS)
