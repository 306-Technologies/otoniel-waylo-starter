import { createHash } from "node:crypto"
import type { AutomationWebhookPayload } from "./types"

export const buildPayload = ({
  eventId,
  type,
  data,
  now,
}: {
  eventId: string
  type: string
  data: Record<string, unknown>
  now: Date
}): AutomationWebhookPayload => ({
  id: eventId,
  type,
  version: "v1",
  timestamp: now.toISOString(),
  data,
})

// Query returns BigNumber totals and Dates; payloads carry plain JSON.
export const toPlainData = (record: unknown): Record<string, unknown> => {
  const plain: unknown = JSON.parse(JSON.stringify(record ?? {}))
  return typeof plain === "object" && plain !== null && !Array.isArray(plain)
    ? Object.fromEntries(Object.entries(plain))
    : {}
}

// The same event redelivered by the bus gets the same id, so it is recorded
// once and receivers can dedupe on it. Without an emit time it can't be
// recognised, and a fresh id is used.
export const eventIdFor = (
  { name, recordId, emittedAt }: { name: string; recordId: string; emittedAt?: unknown },
  fallback: () => string
): string => {
  const time =
    emittedAt instanceof Date || typeof emittedAt === "string" || typeof emittedAt === "number"
      ? new Date(emittedAt)
      : null
  if (!time || Number.isNaN(time.getTime())) {
    return fallback()
  }
  const digest = createHash("sha256").update(`${name}|${recordId}|${time.toISOString()}`).digest("hex")
  return `evt_${digest.slice(0, 26)}`
}
