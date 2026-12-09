import { MedusaError, PaymentSessionStatus } from "@medusajs/framework/utils"

import {
  approved,
  declined,
  details,
  failed,
  fakeAuthorizeNet,
  held,
} from "../../../gateways/authorize-net/__tests__/fake-authorize-net"
import { CardPaymentProviderService } from "../service"
import { OPAQUE, OPTIONS, SESSION_ID, setup } from "./provider"

afterEach(() => jest.restoreAllMocks())

const authorized = async (card: CardPaymentProviderService, amount = 100.5) => {
  const session = await card.initiatePayment({
    amount,
    currency_code: "usd",
    data: { session_id: SESSION_ID, opaque_data: OPAQUE },
  })
  const fake = fakeAuthorizeNet({ create: () => approved("60001") })
  const result = await card.authorizePayment({ data: session.data })
  fake.fetchMock.mockRestore()
  return result.data ?? {}
}

describe("card provider", () => {
  it("registers as pp_card_<id>", () => {
    expect(CardPaymentProviderService.identifier).toBe("card")
  })

  it("refuses incomplete options at boot", () => {
    expect(() => CardPaymentProviderService.validateOptions({ ...OPTIONS, signature_key: "" })).toThrow(
      "signature_key"
    )
    expect(() => CardPaymentProviderService.validateOptions({ ...OPTIONS, environment: "live" })).toThrow(
      "sandbox or production"
    )
  })

  it("starts a session with the server's amount and ignores server-owned fields from the buyer", async () => {
    const { card } = setup()
    const session = await card.initiatePayment({
      amount: 100.5,
      currency_code: "usd",
      data: { session_id: SESSION_ID, opaque_data: OPAQUE, trans_id: "someone-elses", amount: "1.00" },
    })

    expect(session.status).toBe(PaymentSessionStatus.PENDING)
    expect(session.id).toBe(SESSION_ID)
    expect(session.data).toMatchObject({
      method: "card",
      amount: "100.50",
      currency_code: "usd",
      opaque_data: OPAQUE,
      trans_id: null,
      captured_amount: null,
    })
  })

  it("refuses currencies other than USD", async () => {
    const { card } = setup()
    await expect(card.initiatePayment({ amount: 10, currency_code: "eur", data: {} })).rejects.toThrow("USD only")
  })

  it("authorizes without capturing and keeps only masked references", async () => {
    const { card } = setup()
    const session = await card.initiatePayment({
      amount: 100.5,
      currency_code: "usd",
      data: { session_id: SESSION_ID, opaque_data: OPAQUE },
    })
    const { transactions } = fakeAuthorizeNet({ create: () => approved("60001") })

    const result = await card.authorizePayment({ data: session.data })

    expect(result.status).toBe(PaymentSessionStatus.AUTHORIZED)
    expect(transactions()[0]).toMatchObject({ transactionType: "authOnlyTransaction", amount: "100.50" })
    expect(result.data).toMatchObject({
      trans_id: "60001",
      auth_code: "ABC123",
      account_last4: "1111",
      account_type: "Visa",
      capture_mode: "auth_only",
      opaque_data: null,
    })
  })

  it("voids and refuses a bank account sent to the card provider", async () => {
    const { card } = setup()
    const session = await card.initiatePayment({
      amount: 10,
      currency_code: "usd",
      data: { session_id: SESSION_ID, opaque_data: OPAQUE },
    })
    const { transactions } = fakeAuthorizeNet({
      create: () => approved("60009", { accountNumber: "XXXX6789", accountType: "eCheck" }),
    })

    await expect(card.authorizePayment({ data: session.data })).rejects.toThrow("Enter a card")
    expect(transactions()[1]).toEqual({ transactionType: "voidTransaction", refTransId: "60009" })
  })

  it("throws a buyer-facing error when the card is declined", async () => {
    const { card, logger } = setup()
    const session = await card.initiatePayment({
      amount: 10,
      currency_code: "usd",
      data: { session_id: SESSION_ID, opaque_data: OPAQUE },
    })
    fakeAuthorizeNet({ create: () => declined("60002") })

    const attempt = card.authorizePayment({ data: session.data })
    await expect(attempt).rejects.toMatchObject({ type: MedusaError.Types.PAYMENT_AUTHORIZATION_ERROR })
    await expect(attempt).rejects.toThrow("The card was declined")
    expect(logger.info).toHaveBeenCalledWith(expect.stringContaining("codes 2"))
  })

  it("keeps the session in error when the gateway's answer is lost, so the webhook can void it", async () => {
    const { card, logger } = setup()
    const session = await card.initiatePayment({
      amount: 10,
      currency_code: "usd",
      data: { session_id: SESSION_ID, opaque_data: OPAQUE },
    })
    jest.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("timeout"))

    const result = await card.authorizePayment({ data: session.data })

    expect(result.status).toBe(PaymentSessionStatus.ERROR)
    expect(result.data).toMatchObject({ session_id: SESSION_ID, opaque_data: null, trans_id: null })
    expect(logger.error).toHaveBeenCalled()
  })

  it("refuses to record a lost capture for a different amount", async () => {
    const { card, captureAmounts } = setup()
    const data = await authorized(card)
    captureAmounts.set("capt_1", "60")
    fakeAuthorizeNet({
      create: () => failed("311"),
      details: () => details({ transactionStatus: "capturedPendingSettlement", settleAmount: 100.5 }),
    })

    await expect(card.capturePayment({ data, context: { idempotency_key: "capt_1" } })).rejects.toThrow(
      "already captured for 100.50"
    )
  })

  it("asks for the details again without a payment nonce", async () => {
    const { card } = setup()
    const session = await card.initiatePayment({ amount: 10, currency_code: "usd", data: { session_id: SESSION_ID } })
    await expect(card.authorizePayment({ data: session.data })).rejects.toThrow("Enter your payment details again")
  })

  it("leaves a held transaction pending, then authorizes it from the gateway once approved", async () => {
    const { card } = setup()
    const session = await card.initiatePayment({
      amount: 100.5,
      currency_code: "usd",
      data: { session_id: SESSION_ID, opaque_data: OPAQUE },
    })
    fakeAuthorizeNet({ create: () => held("60003") })
    const pending = await card.authorizePayment({ data: session.data })
    expect(pending.status).toBe(PaymentSessionStatus.PENDING_AUTHORIZATION)
    expect(pending.data).toMatchObject({ trans_id: "60003", opaque_data: null })

    const { transactions } = fakeAuthorizeNet({ details: () => details({ transId: "60003" }) })
    const again = await card.authorizePayment({ data: pending.data })

    expect(again.status).toBe(PaymentSessionStatus.AUTHORIZED)
    expect(transactions()).toHaveLength(0)
  })

  it("captures the full amount", async () => {
    const { card, captureAmounts } = setup()
    const data = await authorized(card)
    captureAmounts.set("capt_1", "100.5")
    const { transactions } = fakeAuthorizeNet({ create: () => approved("60001") })

    const result = await card.capturePayment({ data, context: { idempotency_key: "capt_1" } })

    expect(transactions()).toEqual([
      { transactionType: "priorAuthCaptureTransaction", amount: "100.50", refTransId: "60001" },
    ])
    expect(result.data).toMatchObject({ captured_amount: "100.50" })
  })

  it("captures part of the authorization, then refuses a second capture", async () => {
    const { card, captureAmounts } = setup()
    const data = await authorized(card)
    captureAmounts.set("capt_1", "40")
    const { transactions } = fakeAuthorizeNet({ create: () => approved("60001") })

    const first = await card.capturePayment({ data, context: { idempotency_key: "capt_1" } })
    expect(transactions()[0]).toMatchObject({ amount: "40.00" })
    expect(first.data).toMatchObject({ captured_amount: "40.00" })

    captureAmounts.set("capt_2", "60.5")
    const second = card.capturePayment({ data: first.data, context: { idempotency_key: "capt_2" } })
    await expect(second).rejects.toMatchObject({ type: MedusaError.Types.NOT_ALLOWED })
    await expect(second).rejects.toThrow("one capture per authorization")
    expect(transactions()).toHaveLength(1)
  })

  it("records a capture the gateway already took instead of failing", async () => {
    const { card, captureAmounts } = setup()
    const data = await authorized(card)
    captureAmounts.set("capt_1", "100.5")
    fakeAuthorizeNet({
      create: () => failed("311"),
      details: () => details({ transactionStatus: "capturedPendingSettlement", settleAmount: 100.5 }),
    })

    const result = await card.capturePayment({ data, context: { idempotency_key: "capt_1" } })
    expect(result.data).toMatchObject({ captured_amount: "100.50" })
  })

  it("voids an authorization on cancel", async () => {
    const { card } = setup()
    const data = await authorized(card)
    const { transactions } = fakeAuthorizeNet({ create: () => approved("60001") })

    const result = await card.cancelPayment({ data })

    expect(transactions()).toEqual([{ transactionType: "voidTransaction", refTransId: "60001" }])
    expect(result.data).toMatchObject({ voided: true })
    await card.cancelPayment({ data: result.data })
    expect(transactions()).toHaveLength(1)
  })

  it("refunds a settled capture with the masked card, once per refund", async () => {
    const { card } = setup()
    const data = { ...(await authorized(card)), captured_amount: "100.50" }
    const { transactions } = fakeAuthorizeNet({
      details: () => details({ transactionStatus: "settledSuccessfully", settleAmount: 100.5 }),
      create: () => approved("60009"),
    })

    const result = await card.refundPayment({ data, amount: 25, context: { idempotency_key: "ref_1" } })

    expect(transactions()).toEqual([
      {
        transactionType: "refundTransaction",
        amount: "25.00",
        payment: { creditCard: { cardNumber: "1111", expirationDate: "XXXX" } },
        refTransId: "60001",
        order: { invoiceNumber: "ref_1" },
      },
    ])
    expect(result.data).toMatchObject({ refunds: [{ key: "ref_1", trans_id: "60009", amount: "25.00", voided: false }] })

    await card.refundPayment({ data: result.data, amount: 25, context: { idempotency_key: "ref_1" } })
    expect(transactions()).toHaveLength(1)
  })

  it("voids an unsettled capture refunded in full", async () => {
    const { card } = setup()
    const data = { ...(await authorized(card)), captured_amount: "100.50" }
    const { transactions } = fakeAuthorizeNet({
      details: () => details({ transactionStatus: "capturedPendingSettlement", settleAmount: 100.5 }),
      create: () => approved("60001"),
    })

    const result = await card.refundPayment({ data, amount: 100.5, context: { idempotency_key: "ref_1" } })

    expect(transactions()).toEqual([{ transactionType: "voidTransaction", refTransId: "60001" }])
    expect(result.data).toMatchObject({ voided: true, refunds: [{ key: "ref_1", voided: true }] })
  })

  it("refuses a partial refund before settlement", async () => {
    const { card } = setup()
    const data = { ...(await authorized(card)), captured_amount: "100.50" }
    const { transactions } = fakeAuthorizeNet({
      details: () => details({ transactionStatus: "capturedPendingSettlement", settleAmount: 100.5 }),
    })

    await expect(card.refundPayment({ data, amount: 20 })).rejects.toThrow("hasn't settled yet")
    expect(transactions()).toHaveLength(0)
  })

  it("reports the gateway's status", async () => {
    const { card } = setup()
    const data = await authorized(card)
    const states: [string, string, PaymentSessionStatus][] = [
      ["authOnlyTransaction", "authorizedPendingCapture", PaymentSessionStatus.AUTHORIZED],
      ["authOnlyTransaction", "capturedPendingSettlement", PaymentSessionStatus.AUTHORIZED],
      ["authCaptureTransaction", "settledSuccessfully", PaymentSessionStatus.CAPTURED],
      ["authOnlyTransaction", "FDSPendingReview", PaymentSessionStatus.PENDING_AUTHORIZATION],
      ["authOnlyTransaction", "voided", PaymentSessionStatus.CANCELED],
      ["authOnlyTransaction", "declined", PaymentSessionStatus.ERROR],
    ]
    for (const [transactionType, transactionStatus, status] of states) {
      fakeAuthorizeNet({ details: () => details({ transactionType, transactionStatus }) })
      await expect(card.getPaymentStatus({ data })).resolves.toMatchObject({ status })
      jest.restoreAllMocks()
    }
  })
})
