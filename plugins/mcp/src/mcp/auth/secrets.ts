import { createHash, randomBytes, timingSafeEqual } from "node:crypto"

export const SECRET_PREFIX = {
  access: "wmcp_at_",
  refresh: "wmcp_rt_",
  code: "wmcp_ac_",
  confirm: "wmcp_ct_",
} as const

export type SecretKind = keyof typeof SECRET_PREFIX

export function generateSecret(kind: SecretKind): string {
  return `${SECRET_PREFIX[kind]}${randomBytes(32).toString("base64url")}`
}

// Every stored secret has 256 random bits, so an unsalted SHA-256 is enough.
export function hashSecret(value: string): string {
  return createHash("sha256").update(value).digest("hex")
}

export function isSecret(kind: SecretKind, value: string): boolean {
  return value.startsWith(SECRET_PREFIX[kind]) && value.length > SECRET_PREFIX[kind].length
}

// RFC 7636: verifiers are 43 to 128 unreserved characters.
const VERIFIER = /^[A-Za-z0-9\-._~]{43,128}$/

export function isPkceVerifier(value: string): boolean {
  return VERIFIER.test(value)
}

export function verifyPkce(verifier: string, challenge: string): boolean {
  if (!isPkceVerifier(verifier)) {
    return false
  }
  const computed = Buffer.from(createHash("sha256").update(verifier).digest("base64url"))
  const expected = Buffer.from(challenge)
  return computed.length === expected.length && timingSafeEqual(computed, expected)
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonical)
  }
  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
        .map(([key, entry]) => [key, canonical(entry)])
    )
  }
  return value
}

// What a confirm token is bound to: the method, the path as Express matches it
// (lower-cased), and the query and body regardless of key order.
export function hashCall(input: {
  method: string
  path: string
  query?: unknown
  body?: unknown
}): string {
  return hashSecret(
    JSON.stringify([
      input.method.toUpperCase(),
      input.path.toLowerCase(),
      canonical(input.query ?? null),
      canonical(input.body ?? null),
    ])
  )
}
