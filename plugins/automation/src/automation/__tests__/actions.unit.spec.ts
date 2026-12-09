import { publicActionConfig, urlHint } from "../actions"

describe("url hints", () => {
  it("masks subdomains, which can be tokens, and the path", () => {
    expect(urlHint("https://tok3n-abc.hooks.example.com/orders/new")).toBe("https://…example.com/…/new")
    expect(urlHint("https://erp.example/hooks/orders")).toBe("https://erp.example/…ders")
  })

  it("keeps IP addresses and ports, which carry no token", () => {
    expect(urlHint("http://127.0.0.1:4000/hook")).toBe("http://127.0.0.1:4000/…hook")
  })

  it("never returns a stored URL on reads", () => {
    const shown = publicActionConfig("webhook", { url: "https://secret-token.receiver.example/x?key=abc" })
    expect(JSON.stringify(shown)).not.toContain("secret-token")
    expect(JSON.stringify(shown)).not.toContain("key=abc")
  })
})
