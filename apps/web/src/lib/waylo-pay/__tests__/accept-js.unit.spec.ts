import { describe, expect, it } from "vitest"

import { acceptConfig, achConsentText, opaqueDataFrom } from "../accept-js"

describe("acceptConfig", () => {
  it("needs the public login id and client key", () => {
    expect(acceptConfig({})).toBeNull()
    expect(acceptConfig({ NEXT_PUBLIC_AUTHORIZE_NET_API_LOGIN_ID: "login" })).toBeNull()
    expect(
      acceptConfig({
        NEXT_PUBLIC_AUTHORIZE_NET_API_LOGIN_ID: "login",
        NEXT_PUBLIC_AUTHORIZE_NET_CLIENT_KEY: "client",
      })
    ).toEqual({ environment: "sandbox", apiLoginId: "login", clientKey: "client" })
  })

  it("accepts only sandbox or production", () => {
    const env = { NEXT_PUBLIC_AUTHORIZE_NET_API_LOGIN_ID: "login", NEXT_PUBLIC_AUTHORIZE_NET_CLIENT_KEY: "client" }
    expect(acceptConfig({ ...env, NEXT_PUBLIC_AUTHORIZE_NET_ENVIRONMENT: "production" })?.environment).toBe(
      "production"
    )
    expect(acceptConfig({ ...env, NEXT_PUBLIC_AUTHORIZE_NET_ENVIRONMENT: "live" })).toBeNull()
  })
})

describe("opaqueDataFrom", () => {
  it("returns only the payment nonce", () => {
    expect(
      opaqueDataFrom({
        messages: { resultCode: "Ok", message: [{ code: "I_WC_01", text: "Successful." }] },
        opaqueData: { dataDescriptor: "COMMON.ACCEPT.INAPP.PAYMENT", dataValue: "nonce" },
      })
    ).toEqual({ data_descriptor: "COMMON.ACCEPT.INAPP.PAYMENT", data_value: "nonce" })
  })

  it("passes on Accept.js's message when it refuses the details", () => {
    expect(() =>
      opaqueDataFrom({
        messages: { resultCode: "Error", message: [{ code: "E_WC_05", text: "Please provide valid credit card number." }] },
      })
    ).toThrow("Please provide valid credit card number.")
  })
})

describe("achConsentText", () => {
  it("names the store and the amount", () => {
    const text = achConsentText("Acme Supply", "$80.00")
    expect(text).toContain("I authorize Acme Supply to debit")
    expect(text).toContain("$80.00")
  })
})
