import { PaymentSessionStatus } from "@medusajs/framework/utils"

import { approved, details, fakeAuthorizeNet } from "../../../gateways/authorize-net/__tests__/fake-authorize-net"
import { AchPaymentProviderService } from "../service"
import { CONSENT_TEXT, OPAQUE, SESSION_ID, setup } from "./provider"

afterEach(() => jest.restoreAllMocks())

const ECHECK = { accountNumber: "XXXX6789", accountType: "eCheck" }

const BANK_ACCOUNT = {
  accountType: "checking",
  routingNumber: "XXXX0021",
  accountNumber: "XXXX6789",
  nameOnAccount: "Test Buyer",
  echeckType: "WEB",
}

const start = (ach: AchPaymentProviderService, consent = true) =>
  ach.initiatePayment({
    amount: 80,
    currency_code: "usd",
    data: {
      session_id: SESSION_ID,
      opaque_data: OPAQUE,
      ...(consent ? { ach_consent: { text: CONSENT_TEXT, accepted: true } } : {}),
    },
  })

describe("ACH provider", () => {
  it("registers as pp_ach_<id>", () => {
    expect(AchPaymentProviderService.identifier).toBe("ach")
  })

  it("keeps the buyer's debit authorization with the server's timestamp", async () => {
    const { ach } = setup()
    const before = Date.now()
    const session = await start(ach)

    expect(session.data).toMatchObject({ method: "ach", ach_consent: { text: CONSENT_TEXT } })
    const consent = session.data?.ach_consent
    const acceptedAt = typeof consent === "object" && consent !== null && "accepted_at" in consent ? consent.accepted_at : ""
    expect(Date.parse(String(acceptedAt))).toBeGreaterThanOrEqual(before - 1000)
  })

  it("refuses an authorization that doesn't name the amount debited", async () => {
    const { ach } = setup()
    const attempt = ach.initiatePayment({
      amount: 80,
      currency_code: "usd",
      data: { opaque_data: OPAQUE, ach_consent: { text: CONSENT_TEXT.replace("$80.00", "$8.00"), accepted: true } },
    })
    await expect(attempt).rejects.toThrow("doesn't match the order total")
  })

  it("refuses to debit without the authorization", async () => {
    const { ach } = setup()
    const session = await start(ach, false)
    const { transactions } = fakeAuthorizeNet({ create: () => approved("70001", ECHECK) })

    await expect(ach.authorizePayment({ data: session.data })).rejects.toThrow("bank debit authorization")
    expect(transactions()).toHaveLength(0)
  })

  it("authorizes and captures in one call by default", async () => {
    const { ach } = setup()
    const session = await start(ach)
    const { transactions } = fakeAuthorizeNet({ create: () => approved("70001", ECHECK) })

    const result = await ach.authorizePayment({ data: session.data })

    expect(transactions()[0]).toMatchObject({ transactionType: "authCaptureTransaction", amount: "80.00" })
    expect(result.status).toBe(PaymentSessionStatus.CAPTURED)
    expect(result.data).toMatchObject({
      trans_id: "70001",
      account_last4: "6789",
      capture_mode: "auth_capture",
      captured_amount: "80.00",
    })
  })

  it("voids and refuses a card sent to the ACH provider", async () => {
    const { ach } = setup()
    const session = await start(ach)
    const { transactions } = fakeAuthorizeNet({ create: () => approved("70009") })

    await expect(ach.authorizePayment({ data: session.data })).rejects.toThrow("Enter a bank account")
    expect(transactions()[1]).toEqual({ transactionType: "voidTransaction", refTransId: "70009" })
  })

  it("refuses a capture after an auth-and-capture", async () => {
    const { ach } = setup()
    const session = await start(ach)
    fakeAuthorizeNet({ create: () => approved("70001", ECHECK) })
    const { data } = await ach.authorizePayment({ data: session.data })

    await expect(ach.capturePayment({ data, context: { idempotency_key: "capt_1" } })).rejects.toThrow(
      "already captured"
    )
  })

  it("authorizes only, then captures part of it, when capture is deferred", async () => {
    const { ach, captureAmounts } = setup({ ach_capture: "deferred" })
    const session = await start(ach)
    const { transactions } = fakeAuthorizeNet({ create: () => approved("70001", ECHECK) })

    const authorized = await ach.authorizePayment({ data: session.data })
    expect(authorized.status).toBe(PaymentSessionStatus.AUTHORIZED)

    captureAmounts.set("capt_1", "50")
    const captured = await ach.capturePayment({ data: authorized.data, context: { idempotency_key: "capt_1" } })

    expect(transactions().map(({ transactionType, amount }) => [transactionType, amount])).toEqual([
      ["authOnlyTransaction", "80.00"],
      ["priorAuthCaptureTransaction", "50.00"],
    ])
    expect(captured.data).toMatchObject({ captured_amount: "50.00" })
  })

  it("voids an unsettled debit refunded in full", async () => {
    const { ach } = setup()
    const session = await start(ach)
    fakeAuthorizeNet({ create: () => approved("70001", ECHECK) })
    const { data } = await ach.authorizePayment({ data: session.data })
    jest.restoreAllMocks()
    const { transactions } = fakeAuthorizeNet({
      details: () =>
        details({
          transId: "70001",
          transactionType: "authCaptureTransaction",
          transactionStatus: "capturedPendingSettlement",
          settleAmount: 80,
          payment: { bankAccount: BANK_ACCOUNT },
        }),
      create: () => approved("70001", ECHECK),
    })

    const result = await ach.refundPayment({ data, amount: 80, context: { idempotency_key: "ref_1" } })

    expect(transactions()).toEqual([{ transactionType: "voidTransaction", refTransId: "70001" }])
    expect(result.data).toMatchObject({ voided: true })
  })

  it("refunds a settled debit to the masked bank account", async () => {
    const { ach } = setup()
    const session = await start(ach)
    fakeAuthorizeNet({ create: () => approved("70001", ECHECK) })
    const { data } = await ach.authorizePayment({ data: session.data })
    jest.restoreAllMocks()
    const { transactions } = fakeAuthorizeNet({
      details: () =>
        details({
          transId: "70001",
          transactionType: "authCaptureTransaction",
          transactionStatus: "settledSuccessfully",
          settleAmount: 80,
          payment: { bankAccount: BANK_ACCOUNT },
        }),
      create: () => approved("70009", ECHECK),
    })

    await ach.refundPayment({ data, amount: 30, context: { idempotency_key: "ref_1" } })

    expect(transactions()).toEqual([
      {
        transactionType: "refundTransaction",
        amount: "30.00",
        payment: {
          bankAccount: {
            accountType: "checking",
            routingNumber: "0021",
            accountNumber: "6789",
            nameOnAccount: "Test Buyer",
            echeckType: "WEB",
          },
        },
        refTransId: "70001",
        order: { invoiceNumber: "ref_1" },
      },
    ])
  })
})
