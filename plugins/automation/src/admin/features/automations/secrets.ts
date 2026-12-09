import type { AutomationSecret } from "./types"

// Secrets are shown once, on the page saving leads to. Kept in memory only,
// never in the URL or storage. Reading is pure (React may call a state
// initializer twice); the page clears them when it's dismissed or left.
let pending: { automationId: string; secrets: AutomationSecret[] } | null = null

export const holdSecrets = (automationId: string, secrets: AutomationSecret[]): void => {
  pending = secrets.length ? { automationId, secrets } : null
}

export const heldSecrets = (automationId: string): AutomationSecret[] =>
  pending?.automationId === automationId ? pending.secrets : []

export const clearSecrets = (automationId: string): void => {
  if (pending?.automationId === automationId) {
    pending = null
  }
}
