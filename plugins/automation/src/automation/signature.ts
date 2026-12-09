import { createHmac, randomBytes, timingSafeEqual } from "node:crypto"

const PREFIX = "whsec_"

export const generateWebhookSecret = (): string =>
  `${PREFIX}${randomBytes(24).toString("base64")}`

const keyOf = (secret: string): Buffer =>
  Buffer.from(secret.startsWith(PREFIX) ? secret.slice(PREFIX.length) : secret, "base64")

// Standard Webhooks: v1,<base64 HMAC-SHA256 of "<id>.<timestamp>.<body>">.
export function signWebhook({
  secret,
  id,
  timestamp,
  body,
}: {
  secret: string
  id: string
  timestamp: number
  body: string
}): string {
  const digest = createHmac("sha256", keyOf(secret))
    .update(`${id}.${timestamp}.${body}`)
    .digest("base64")
  return `v1,${digest}`
}

export function verifyWebhook(input: {
  secret: string
  id: string
  timestamp: number
  body: string
  signature: string
}): boolean {
  const expected = Buffer.from(signWebhook(input))
  return input.signature
    .split(" ")
    .map((candidate) => Buffer.from(candidate))
    .some((candidate) => candidate.length === expected.length && timingSafeEqual(candidate, expected))
}
