import type { McpEndpoint } from "../../modules/mcp-auth/types"

export const RATE_LIMITS: Record<McpEndpoint, number> = {
  admin: 120,
  store: 30,
}

export const RATE_WINDOW_MS = 60_000

export function rateWindow(now: number): { start: Date; retryAfterSeconds: number } {
  const start = Math.floor(now / RATE_WINDOW_MS) * RATE_WINDOW_MS
  return {
    start: new Date(start),
    retryAfterSeconds: Math.max(1, Math.ceil((start + RATE_WINDOW_MS - now) / 1000)),
  }
}
