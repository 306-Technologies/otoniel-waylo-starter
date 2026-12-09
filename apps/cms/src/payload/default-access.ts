import type { SanitizedConfig } from "payload"

import { staffOnly } from "./access"

// Only Payload's own collections and globals (slug `payload-*`) are changed. Ours set their
// own access in their config. Payload's preferences stay owner-only.
const isPayloadOwned = (slug: string): boolean =>
  slug.startsWith("payload-") && slug !== "payload-preferences"

const GLOBAL_OPERATIONS = ["read", "readVersions", "update"] as const

const OPERATIONS = [
  "create",
  "read",
  "readVersions",
  "update",
  "delete",
  "unlock",
] as const

/**
 * Payload's default lets any signed-in user do anything, which would make every API key
 * (preview, sync, storefront) a write credential. Every collection Payload adds itself (locked
 * documents, migrations, and any added later) gets `staffOnly` for every operation instead,
 * and so does any global Payload adds.
 */
export const withStaffOnlyDefaults = (
  config: SanitizedConfig,
): SanitizedConfig => {
  for (const collection of config.collections) {
    if (!isPayloadOwned(collection.slug)) continue
    for (const operation of OPERATIONS) {
      collection.access[operation] = staffOnly
    }
  }
  for (const global of config.globals) {
    if (!isPayloadOwned(global.slug)) continue
    for (const operation of GLOBAL_OPERATIONS) {
      global.access[operation] = staffOnly
    }
  }
  return config
}
