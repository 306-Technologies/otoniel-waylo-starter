import type { UserAccess } from "./types"

const TTL_MS = 30_000

// Per process. Role changes clear it here at once; other server instances
// pick them up within TTL_MS.
const entries = new Map<string, { access: UserAccess; expires_at: number }>()

// Bumped on every clear, so a lookup that started before a role change
// can't put its stale result back afterwards.
let generation = 0

export const cacheGeneration = (): number => generation

export const readCachedAccess = (userId: string): UserAccess | null => {
  const entry = entries.get(userId)
  if (!entry || entry.expires_at < Date.now()) {
    entries.delete(userId)
    return null
  }
  return entry.access
}

export const cacheAccess = (access: UserAccess, loadedAt: number): void => {
  if (loadedAt !== generation) {
    return
  }
  entries.set(access.user_id, { access, expires_at: Date.now() + TTL_MS })
}

export const clearAccessCache = (): void => {
  generation += 1
  entries.clear()
}
