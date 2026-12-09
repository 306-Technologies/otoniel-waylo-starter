import { toDecimalAmount } from "../../amount"
import { AuthorizeNetError } from "../client"
import { AuthorizeNetGateway } from "../gateway"
import { verifyAuthorizeNetSignature } from "../signature"
import { approved, details, fakeAuthorizeNet, notification, sign, SIGNATURE_KEY } from "./fake-authorize-net"

const gateway = () =>
  new AuthorizeNetGateway({
    apiLoginId: "login",
    transactionKey: "transaction-key",
    signatureKey: SIGNATURE_KEY,
    environment: "sandbox",
  })

afterEach(() => jest.restoreAllMocks())

describe("toDecimalAmount", () => {
  it("formats Medusa amounts as dollars and cents", () => {
    expect(toDecimalAmount(10)).toBe("10.00")
    expect(toDecimalAmount("100.5")).toBe("100.50")
    expect(toDecimalAmount(10.005)).toBe("10.01")
    expect(toDecimalAmount({ value: "19.999", precision: 20 })).toBe("20.00")
  })

  it("refuses zero and negative amounts", () => {
    expect(() => toDecimalAmount(0)).toThrow("greater than 0")
    expect(() => toDecimalAmount(-1)).toThrow("greater than 0")
  })
})

describe("AuthorizeNetGateway", () => {
  it("sends an auth-only request in schema order to the sandbox", async () => {
    const { fetchMock, sent } = fakeAuthorizeNet({ create: () => approved("60001") })

    const result = await gateway().authorize({
      method: "card",
      amount: "100.50",
      payment: { descriptor: "COMMON.ACCEPT.INAPP.PAYMENT", value: "nonce" },
      capture: false,
      sessionId: "payses_01TEST000000000000000001",
    })

    expect(fetchMock.mock.calls[0][0]).toBe("https://apitest.authorize.net/xml/v1/request.api")
    const request = sent[0].createTransactionRequest
    expect(Object.keys(request ?? {})).toEqual(["merchantAuthentication", "transactionRequest"])
    expect(Object.keys(request?.transactionRequest ?? {})).toEqual([
      "transactionType",
      "amount",
      "payment",
      "userFields",
    ])
    expect(request?.transactionRequest).toEqual({
      transactionType: "authOnlyTransaction",
      amount: "100.50",
      payment: { opaqueData: { dataDescriptor: "COMMON.ACCEPT.INAPP.PAYMENT", dataValue: "nonce" } },
      userFields: { userField: [{ name: "session_id", value: "payses_01TEST000000000000000001" }] },
    })
    expect(result).toEqual({
      outcome: "approved",
      transId: "60001",
      authCode: "ABC123",
      last4: "1111",
      accountType: "Visa",
      errors: [],
    })
  })

  it("reads masked payment details and the session from a transaction", async () => {
    fakeAuthorizeNet({
      details: () =>
        details({
          transactionType: "authCaptureTransaction",
          transactionStatus: "settledSuccessfully",
          settleAmount: "100.5",
          payment: {
            bankAccount: {
              accountType: "businessChecking",
              routingNumber: "XXXX0021",
              accountNumber: "XXXX6789",
              nameOnAccount: "Test Buyer",
              echeckType: "WEB",
            },
          },
        }),
    })

    await expect(gateway().getTransaction("60001")).resolves.toEqual({
      transId: "60001",
      state: "settled",
      captureMode: "auth_capture",
      authAmount: "100.50",
      settleAmount: "100.50",
      sessionId: "payses_01TEST000000000000000001",
      account: {
        kind: "ach",
        accountType: "businessChecking",
        maskedRouting: "XXXX0021",
        maskedAccount: "XXXX6789",
        nameOnAccount: "Test Buyer",
        echeckType: "WEB",
      },
    })
  })

  it("turns HTTP failures and unexpected bodies into errors without credentials", async () => {
    jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("nope", { status: 500 }))
    const first = gateway().void("60001")
    await expect(first).rejects.toBeInstanceOf(AuthorizeNetError)
    await expect(first).rejects.toThrow("returned HTTP 500")

    jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("{}", { status: 200 }))
    const second = gateway().void("60001")
    await expect(second).rejects.toThrow("unexpected response")
    await expect(second).rejects.not.toThrow("transaction-key")
  })

  it("reads a webhook notification", () => {
    const body = notification("n-1", "net.authorize.payment.void.created")
    expect(gateway().parseWebhook(Buffer.from(body))).toEqual({
      id: "n-1",
      type: "net.authorize.payment.void.created",
      transId: "60001",
    })
    expect(gateway().parseWebhook("not json")).toBeNull()
    expect(gateway().parseWebhook(JSON.stringify({ eventType: "x" }))).toBeNull()
  })
})

describe("verifyAuthorizeNetSignature", () => {
  const body = notification("n-1", "net.authorize.payment.authorization.created")

  it("accepts the HMAC-SHA512 of the raw body in either case", () => {
    expect(verifyAuthorizeNetSignature(body, { "x-anet-signature": sign(body) }, SIGNATURE_KEY)).toBe(true)
    expect(
      verifyAuthorizeNetSignature(Buffer.from(body), { "X-ANET-Signature": sign(body).toLowerCase() }, SIGNATURE_KEY)
    ).toBe(true)
  })

  it("rejects a missing, wrong or malformed signature", () => {
    expect(verifyAuthorizeNetSignature(body, {}, SIGNATURE_KEY)).toBe(false)
    expect(verifyAuthorizeNetSignature(body, { "x-anet-signature": sign(body, "other-key") }, SIGNATURE_KEY)).toBe(false)
    expect(verifyAuthorizeNetSignature(`${body} `, { "x-anet-signature": sign(body) }, SIGNATURE_KEY)).toBe(false)
    expect(verifyAuthorizeNetSignature(body, { "x-anet-signature": "sha512=ABC" }, SIGNATURE_KEY)).toBe(false)
    expect(verifyAuthorizeNetSignature(body, { "x-anet-signature": sign(body).slice(7) }, SIGNATURE_KEY)).toBe(false)
  })

  it("rejects everything when the signature key is unset", () => {
    expect(verifyAuthorizeNetSignature(body, { "x-anet-signature": sign(body) }, undefined)).toBe(false)
    expect(verifyAuthorizeNetSignature(body, { "x-anet-signature": sign(body, "") }, "")).toBe(false)
  })
})
