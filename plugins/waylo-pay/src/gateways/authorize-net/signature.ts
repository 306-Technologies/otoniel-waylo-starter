import { createHmac, timingSafeEqual } from "node:crypto"

const PREFIX = "sha512="

const headerValue = (headers: Record<string, unknown>, name: string): string | null => {
  const key = Object.keys(headers).find((candidate) => candidate.toLowerCase() === name)
  const value = key === undefined ? undefined : headers[key]
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === "string" ? first : null
}

export function verifyAuthorizeNetSignature(
  rawBody: string | Buffer,
  headers: Record<string, unknown>,
  signatureKey: string | undefined
): boolean {
  if (!signatureKey || (typeof rawBody !== "string" && !Buffer.isBuffer(rawBody))) return false
  const header = headerValue(headers, "x-anet-signature")
  if (!header || !header.toLowerCase().startsWith(PREFIX)) return false

  const expected = Buffer.from(
    createHmac("sha512", signatureKey).update(rawBody).digest("hex").toUpperCase(),
    "utf8"
  )
  const received = Buffer.from(header.slice(PREFIX.length).trim().toUpperCase(), "utf8")
  return received.length === expected.length && timingSafeEqual(received, expected)
}
