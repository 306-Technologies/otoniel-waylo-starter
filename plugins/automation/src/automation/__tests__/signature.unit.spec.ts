import { generateWebhookSecret, signWebhook, verifyWebhook } from "../signature"

// Test vector from the Standard Webhooks specification.
const VECTOR = {
  secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw",
  id: "msg_p5jXN8AQM9LWM0D4loKWxJek",
  timestamp: 1614265330,
  body: '{"test": 2432232314}',
  signature: "v1,g0hM9SsE+OTPJTGt/tmIKtSyZlE3uFJELVlNIOLJ1OE=",
}

describe("webhook signature", () => {
  it("matches the Standard Webhooks test vector", () => {
    expect(signWebhook(VECTOR)).toBe(VECTOR.signature)
    expect(verifyWebhook(VECTOR)).toBe(true)
  })

  it("rejects a changed body or a wrong secret", () => {
    expect(verifyWebhook({ ...VECTOR, body: '{"test": 1}' })).toBe(false)
    expect(verifyWebhook({ ...VECTOR, secret: generateWebhookSecret() })).toBe(false)
  })

  it("accepts any of several space-separated signatures", () => {
    expect(verifyWebhook({ ...VECTOR, signature: `v1,bm9wZQ== ${VECTOR.signature}` })).toBe(true)
  })

  it("generates prefixed random secrets", () => {
    const secret = generateWebhookSecret()
    expect(secret).toMatch(/^whsec_[A-Za-z0-9+/]+=*$/)
    expect(secret).not.toBe(generateWebhookSecret())
  })
})
