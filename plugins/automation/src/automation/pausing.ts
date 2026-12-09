export const PAUSE_AFTER_FAILED_DELIVERIES = 5

export const PAUSED_DELIVERY_ERROR = "The automation is paused."

export type DeliveryOutcome = "delivered" | "retrying" | "failed"

export type HealthChange = { consecutive_failures: number; pause: boolean }

export const healthAfter = (consecutiveFailures: number, outcome: DeliveryOutcome): HealthChange | null => {
  if (outcome === "retrying") {
    return null
  }
  if (outcome === "delivered") {
    return consecutiveFailures === 0 ? null : { consecutive_failures: 0, pause: false }
  }
  const failures = consecutiveFailures + 1
  return { consecutive_failures: failures, pause: failures >= PAUSE_AFTER_FAILED_DELIVERIES }
}

export const pausedReason = (failures: number, lastError: string | null): string =>
  `Paused after ${failures} deliveries in a row failed.${lastError ? ` Last error: ${lastError}` : ""}`

export const pausedNotice = (name: string, failures: number): string =>
  `"${name}" was paused after ${failures} deliveries in a row failed. Resuming it re-sends the deliveries held while it was paused.`
