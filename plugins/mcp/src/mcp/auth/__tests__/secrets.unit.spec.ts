import { createHash } from "node:crypto"
import { generateSecret, hashCall, hashSecret, isSecret, verifyPkce } from "../secrets"

const challengeFor = (verifier: string) => createHash("sha256").update(verifier).digest("base64url")

describe("secrets", () => {
  it("generates prefixed, distinct secrets", () => {
    const a = generateSecret("access")
    const b = generateSecret("access")
    expect(a).toMatch(/^wmcp_at_[A-Za-z0-9_-]{43}$/)
    expect(a).not.toBe(b)
    expect(isSecret("access", a)).toBe(true)
    expect(isSecret("refresh", a)).toBe(false)
    expect(isSecret("access", "wmcp_at_")).toBe(false)
  })

  it("hashes without keeping the secret", () => {
    const secret = generateSecret("refresh")
    expect(hashSecret(secret)).toMatch(/^[0-9a-f]{64}$/)
    expect(hashSecret(secret)).not.toContain(secret)
  })

  it("checks an S256 PKCE verifier", () => {
    const verifier = "a".repeat(43)
    expect(verifyPkce(verifier, challengeFor(verifier))).toBe(true)
    expect(verifyPkce("b".repeat(43), challengeFor(verifier))).toBe(false)
    expect(verifyPkce("short", challengeFor("short"))).toBe(false)
    expect(verifyPkce(verifier, verifier)).toBe(false)
  })

  it("binds a call regardless of key order and path case", () => {
    const base = { method: "POST", path: "/admin/payments/pay_1/refund", body: { amount: 10, note: "x" } }
    expect(hashCall(base)).toBe(
      hashCall({ method: "post", path: "/ADMIN/payments/PAY_1/refund", body: { note: "x", amount: 10 } })
    )
    expect(hashCall(base)).not.toBe(hashCall({ ...base, body: { amount: 11, note: "x" } }))
    expect(hashCall(base)).not.toBe(hashCall({ ...base, path: "/admin/payments/pay_2/refund" }))
    expect(hashCall(base)).not.toBe(hashCall({ ...base, query: { force: true } }))
  })
})
