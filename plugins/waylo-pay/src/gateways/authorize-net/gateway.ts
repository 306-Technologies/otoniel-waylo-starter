import { MathBN } from "@medusajs/framework/utils"

import type {
  AuthorizeInput,
  GatewayAccount,
  GatewayCaptureMode,
  GatewayResult,
  GatewayTransaction,
  GatewayTransactionState,
  GatewayWebhookEvent,
  PaymentGateway,
} from "../types"
import {
  AuthorizeNetError,
  createAuthorizeNetClient,
  type AuthorizeNetClient,
  type AuthorizeNetCredentials,
  type AuthorizeNetPayment,
  type Fetch,
} from "./client"
import { WebhookNotificationSchema, type CreateTransactionResponse } from "./schemas"
import { verifyAuthorizeNetSignature } from "./signature"

export type AuthorizeNetGatewayConfig = AuthorizeNetCredentials & { signatureKey: string | undefined }

const OUTCOMES: Record<string, GatewayResult["outcome"]> = { "1": "approved", "2": "declined", "4": "held" }

const STATES: Record<string, GatewayTransactionState> = {
  authorizedPendingCapture: "authorized",
  capturedPendingSettlement: "captured",
  settledSuccessfully: "settled",
  FDSPendingReview: "held",
  FDSAuthorizedPendingReview: "held",
  underReview: "held",
  authorizedPendingRelease: "held",
  voided: "voided",
  declined: "declined",
  expired: "declined",
  failedReview: "declined",
  generalError: "failed",
  communicationError: "failed",
  settlementError: "failed",
  couldNotVoid: "failed",
  returnedItem: "returned",
  chargeback: "returned",
}

const CAPTURE_MODES: Record<string, GatewayCaptureMode> = {
  authOnlyTransaction: "auth_only",
  authCaptureTransaction: "auth_capture",
}

const lastFour = (masked: string | undefined): string | null => {
  const digits = masked?.match(/(\d{4})$/)
  return digits ? digits[1] : null
}

const decimal = (amount: number | string | undefined): string | null =>
  amount === undefined || MathBN.eq(amount, 0) ? null : MathBN.convert(amount).toFixed(2)

const toResult = (response: CreateTransactionResponse): GatewayResult => {
  const transaction = response.transactionResponse
  const errors = transaction?.errors?.length
    ? transaction.errors.map(({ errorCode, errorText }) => ({ code: errorCode, text: errorText }))
    : (response.messages.message ?? []).map(({ code, text }) => ({ code, text }))
  const outcome = OUTCOMES[transaction?.responseCode ?? ""] ?? "error"
  return {
    outcome,
    transId: transaction?.transId && transaction.transId !== "0" ? transaction.transId : null,
    authCode: transaction?.authCode || null,
    last4: lastFour(transaction?.accountNumber),
    accountType: transaction?.accountType || null,
    errors: outcome === "approved" ? [] : errors,
  }
}

const refundPayment = (account: GatewayAccount): AuthorizeNetPayment => {
  if (account.kind === "card") {
    return { creditCard: { cardNumber: lastFour(account.maskedNumber) ?? "", expirationDate: "XXXX" } }
  }
  return {
    bankAccount: {
      accountType: account.accountType,
      routingNumber: lastFour(account.maskedRouting) ?? "",
      accountNumber: lastFour(account.maskedAccount) ?? "",
      nameOnAccount: account.nameOnAccount,
      ...(account.echeckType ? { echeckType: account.echeckType } : {}),
    },
  }
}

export class AuthorizeNetGateway implements PaymentGateway {
  private readonly client: AuthorizeNetClient

  constructor(
    private readonly config: AuthorizeNetGatewayConfig,
    fetchImpl?: Fetch
  ) {
    this.client = createAuthorizeNetClient(config, fetchImpl)
  }

  async authorize(input: AuthorizeInput): Promise<GatewayResult> {
    const response = await this.client.createTransaction({
      transactionType: input.capture ? "authCaptureTransaction" : "authOnlyTransaction",
      amount: input.amount,
      payment: { opaqueData: { dataDescriptor: input.payment.descriptor, dataValue: input.payment.value } },
      sessionId: input.sessionId,
    })
    return toResult(response)
  }

  async capture({ transId, amount }: { transId: string; amount: string }): Promise<GatewayResult> {
    return toResult(
      await this.client.createTransaction({ transactionType: "priorAuthCaptureTransaction", amount, refTransId: transId })
    )
  }

  async void(transId: string): Promise<GatewayResult> {
    return toResult(await this.client.createTransaction({ transactionType: "voidTransaction", refTransId: transId }))
  }

  async refund(input: { transId: string; amount: string; account: GatewayAccount; reference: string }): Promise<GatewayResult> {
    return toResult(
      await this.client.createTransaction({
        transactionType: "refundTransaction",
        amount: input.amount,
        payment: refundPayment(input.account),
        refTransId: input.transId,
        invoiceNumber: input.reference.slice(-20),
      })
    )
  }

  async getTransaction(transId: string): Promise<GatewayTransaction> {
    const { transaction } = await this.client.getTransactionDetails(transId)
    if (!transaction) {
      throw new AuthorizeNetError(`Authorize.net has no transaction ${transId}`)
    }
    const captureMode = CAPTURE_MODES[transaction.transactionType] ?? "other"
    const state =
      transaction.transactionStatus === "approvedReview"
        ? captureMode === "auth_capture"
          ? "captured"
          : "authorized"
        : (STATES[transaction.transactionStatus] ?? "other")
    const { creditCard, bankAccount } = transaction.payment ?? {}
    const account: GatewayAccount | null = creditCard
      ? { kind: "card", maskedNumber: creditCard.cardNumber, maskedExpiry: creditCard.expirationDate }
      : bankAccount
        ? {
            kind: "ach",
            accountType: bankAccount.accountType ?? "checking",
            maskedRouting: bankAccount.routingNumber,
            maskedAccount: bankAccount.accountNumber,
            nameOnAccount: bankAccount.nameOnAccount,
            echeckType: bankAccount.echeckType ?? null,
          }
        : null
    const sessionField = transaction.userFields?.userField.find(({ name }) => name === "session_id")

    return {
      transId: transaction.transId,
      state,
      captureMode,
      authAmount: decimal(transaction.authAmount),
      settleAmount: decimal(transaction.settleAmount),
      sessionId: sessionField?.value || null,
      account,
    }
  }

  verifyWebhook(rawBody: string | Buffer, headers: Record<string, unknown>): boolean {
    return verifyAuthorizeNetSignature(rawBody, headers, this.config.signatureKey)
  }

  parseWebhook(rawBody: string | Buffer): GatewayWebhookEvent | null {
    let json: unknown
    try {
      json = JSON.parse((typeof rawBody === "string" ? rawBody : rawBody.toString("utf8")).replace(/^\uFEFF/, ""))
    } catch {
      return null
    }
    const parsed = WebhookNotificationSchema.safeParse(json)
    if (!parsed.success) return null
    const transId = parsed.data.payload?.id
    return {
      id: parsed.data.notificationId,
      type: parsed.data.eventType,
      transId: transId === undefined || transId === "" ? null : String(transId),
    }
  }
}
