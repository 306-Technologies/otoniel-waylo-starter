import { nextAttemptAt } from "./backoff"
import type { SendResult } from "./send"
import type { ItemAttemptUpdate } from "../modules/cms-sync/service"

// The item's state after one attempt: synced, retrying at the next backoff time, or failed.
export function attemptOutcome(
  result: SendResult,
  attempts: number,
  attemptedAt: Date,
): ItemAttemptUpdate {
  if (result.ok) {
    return {
      status: "synced",
      attempts,
      last_attempt_at: attemptedAt,
      next_attempt_at: null,
      last_error: null,
    }
  }
  const retryAt = result.retryable ? nextAttemptAt(attempts, attemptedAt) : null
  return {
    status: retryAt ? "retrying" : "failed",
    attempts,
    last_attempt_at: attemptedAt,
    next_attempt_at: retryAt,
    last_error: result.error,
  }
}
