const MINUTE = 60_000

// Delay before each retry, as in the automation plugin. An item gets one first attempt plus
// these, then it is `failed` until a new change, a full sync or a retry from the admin.
export const RETRY_DELAYS_MS = [
  1 * MINUTE,
  5 * MINUTE,
  15 * MINUTE,
  60 * MINUTE,
  3 * 60 * MINUTE,
  6 * 60 * MINUTE,
  12 * 60 * MINUTE,
]

export const MAX_ATTEMPTS = RETRY_DELAYS_MS.length + 1

export const nextAttemptAt = (attempts: number, now: Date): Date | null => {
  const delay = RETRY_DELAYS_MS[attempts - 1]
  return delay === undefined ? null : new Date(now.getTime() + delay)
}
