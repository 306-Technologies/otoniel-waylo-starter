import { PaymentActions } from "@medusajs/framework/utils"

import {
  approved,
  details,
  fakeAuthorizeNet,
  notification,
  sign,
} from "../../../gateways/authorize-net/__tests__/fake-authorize-net"
import { SESSION_ID, setup } from "./provider"

afterEach(() => jest.restoreAllMocks())

const AUTHORIZATION = "net.authorize.payment.authorization.created"

const delivery = (body: string, signature: string | null = sign(body)) => ({
  data: JSON.parse(body),
  rawData: Buffer.from(body),
  headers: signature === null ? {} : { "x-anet-signature": signature },
})

const sessionData = (transId: string | null) => ({
  method: "card",
  session_id: SESSION_ID,
  amount: "100.50",
  currency_code: "usd",
  opaque_data: null,
  ach_consent: null,
  trans_id: transId,
  auth_code: null,
  account_last4: null,
  account_type: null,
  capture_mode: transId ? "auth_only" : null,
  captured_amount: null,
  voided: false,
  refunds: [],
})

const withSession = (status: string, transId: string | null) => {
  const context = setup()
  context.sessions.set(SESSION_ID, { status, data: sessionData(transId) })
  return context
}

describe("Authorize.net webhooks", () => {
  it("maps a signed event to the transaction's current state", async () => {
    const { card, inbox } = withSession("pending_authorization", "60001")
    fakeAuthorizeNet({ details: () => details() })

    const result = await card.getWebhookActionAndData(delivery(notification("n-1", AUTHORIZATION)))

    expect(result).toEqual({ action: PaymentActions.AUTHORIZED, data: { session_id: SESSION_ID, amount: "100.50" } })
    expect(inbox.claimWebhookEvent).toHaveBeenCalledWith({
      provider: "authorize-net",
      notification_id: "n-1",
      event_type: AUTHORIZATION,
      transaction_id: "60001",
    })
  })

  it("rejects a missing or wrong signature before doing anything", async () => {
    const { card, inbox, logger } = withSession("authorized", "60001")
    const { fetchMock } = fakeAuthorizeNet({ details: () => details() })
    const body = notification("n-1", AUTHORIZATION)

    await expect(card.getWebhookActionAndData(delivery(body, null))).resolves.toEqual({
      action: PaymentActions.NOT_SUPPORTED,
    })
    await expect(card.getWebhookActionAndData(delivery(body, sign(body, "other-key")))).resolves.toEqual({
      action: PaymentActions.NOT_SUPPORTED,
    })
    await expect(
      card.getWebhookActionAndData({ ...delivery(body), rawData: Buffer.from(body.replace("n-1", "n-2")) })
    ).resolves.toEqual({ action: PaymentActions.NOT_SUPPORTED })

    expect(fetchMock).not.toHaveBeenCalled()
    expect(inbox.claimWebhookEvent).not.toHaveBeenCalled()
    expect(logger.warn).toHaveBeenCalledTimes(3)
  })

  it("treats a repeated notification as a no-op once Medusa has the payment, even on the other provider", async () => {
    const { card, ach, sessions } = withSession("pending_authorization", "60001")
    fakeAuthorizeNet({ details: () => details() })
    const body = notification("n-1", AUTHORIZATION)

    const first = await card.getWebhookActionAndData(delivery(body))
    sessions.set(SESSION_ID, { status: "authorized", data: sessionData("60001") })
    const again = await card.getWebhookActionAndData(delivery(body))
    const elsewhere = await ach.getWebhookActionAndData(delivery(body))

    expect(first.action).toBe(PaymentActions.AUTHORIZED)
    expect(again).toEqual({ action: PaymentActions.NOT_SUPPORTED })
    expect(elsewhere).toEqual({ action: PaymentActions.NOT_SUPPORTED })
  })

  it("replays a repeat while Medusa hasn't recorded the payment, so a failed run's retry lands", async () => {
    const { card } = withSession("pending_authorization", "60001")
    fakeAuthorizeNet({ details: () => details() })
    const body = notification("n-1", AUTHORIZATION)

    await card.getWebhookActionAndData(delivery(body))
    const retry = await card.getWebhookActionAndData(delivery(body))

    expect(retry.action).toBe(PaymentActions.AUTHORIZED)
  })

  it("releases the claim when the lookup fails", async () => {
    const { card, claims } = withSession("pending_authorization", "60001")
    const body = notification("n-1", AUTHORIZATION)
    jest.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response("down", { status: 503 }))

    await expect(card.getWebhookActionAndData(delivery(body))).rejects.toThrow("HTTP 503")
    expect(claims.size).toBe(0)
  })

  it.each([
    ["authOnlyTransaction", "capturedPendingSettlement", PaymentActions.AUTHORIZED],
    ["authCaptureTransaction", "capturedPendingSettlement", PaymentActions.SUCCESSFUL],
    ["authCaptureTransaction", "settledSuccessfully", PaymentActions.SUCCESSFUL],
    ["authOnlyTransaction", "approvedReview", PaymentActions.AUTHORIZED],
    ["authOnlyTransaction", "FDSPendingReview", PaymentActions.PENDING_AUTHORIZATION],
    ["authOnlyTransaction", "voided", PaymentActions.CANCELED],
    ["authOnlyTransaction", "declined", PaymentActions.FAILED],
    ["authCaptureTransaction", "returnedItem", PaymentActions.FAILED],
    ["authOnlyTransaction", "refundSettledSuccessfully", PaymentActions.NOT_SUPPORTED],
  ])("maps a %s in %s to %s", async (transactionType, transactionStatus, action) => {
    const { card } = withSession("pending_authorization", "60001")
    fakeAuthorizeNet({ details: () => details({ transactionType, transactionStatus }) })

    const result = await card.getWebhookActionAndData(delivery(notification("n-1", AUTHORIZATION)))
    expect(result.action).toBe(action)
  })

  it("doesn't move a voided payment back when its authorization event arrives late", async () => {
    const { card } = withSession("authorized", "60001")
    fakeAuthorizeNet({ details: () => details({ transactionStatus: "voided" }) })

    const voided = await card.getWebhookActionAndData(delivery(notification("n-2", "net.authorize.payment.void.created")))
    const late = await card.getWebhookActionAndData(delivery(notification("n-1", AUTHORIZATION)))

    expect(voided.action).toBe(PaymentActions.CANCELED)
    expect(late.action).toBe(PaymentActions.CANCELED)
  })

  it.each([
    ["the session is gone", null, null],
    ["the session failed without a transaction", "error", null],
    ["the session recorded another transaction", "authorized", "60099"],
  ])("voids a transaction no payment recorded when %s", async (_case, status, transId) => {
    const context = setup()
    if (status) context.sessions.set(SESSION_ID, { status, data: sessionData(transId) })
    const { transactions } = fakeAuthorizeNet({
      details: () => details({ transactionType: "authCaptureTransaction", transactionStatus: "capturedPendingSettlement" }),
      create: () => approved("60001"),
    })

    const result = await context.card.getWebhookActionAndData(
      delivery(notification("n-1", "net.authorize.payment.authcapture.created"))
    )

    expect(result).toEqual({ action: PaymentActions.NOT_SUPPORTED })
    expect(transactions()).toEqual([{ transactionType: "voidTransaction", refTransId: "60001" }])
  })

  it("leaves a transaction alone while its authorization is still being recorded", async () => {
    const { card } = withSession("pending", null)
    const { transactions } = fakeAuthorizeNet({ details: () => details() })

    const result = await card.getWebhookActionAndData(delivery(notification("n-1", AUTHORIZATION)))

    expect(result.action).toBe(PaymentActions.AUTHORIZED)
    expect(transactions()).toHaveLength(0)
  })

  it("ignores transactions from outside Waylo Commerce and unknown event types", async () => {
    const { card, inbox } = setup()
    const { fetchMock } = fakeAuthorizeNet({ details: () => details({ userFields: undefined }) })

    const foreign = await card.getWebhookActionAndData(delivery(notification("n-1", AUTHORIZATION)))
    const unknown = await card.getWebhookActionAndData(
      delivery(notification("n-2", "net.authorize.customer.created"))
    )

    expect(foreign).toEqual({ action: PaymentActions.NOT_SUPPORTED })
    expect(unknown).toEqual({ action: PaymentActions.NOT_SUPPORTED })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(inbox.claimWebhookEvent).toHaveBeenCalledTimes(1)
  })
})
