import type {
  AuthorizePaymentInput,
  AuthorizePaymentOutput,
  BigNumberRawValue,
  CancelPaymentInput,
  CancelPaymentOutput,
  CapturePaymentInput,
  CapturePaymentOutput,
  DeletePaymentInput,
  DeletePaymentOutput,
  GetPaymentStatusInput,
  GetPaymentStatusOutput,
  InitiatePaymentInput,
  InitiatePaymentOutput,
  Logger,
  ProviderWebhookPayload,
  RefundPaymentInput,
  RefundPaymentOutput,
  RetrievePaymentInput,
  RetrievePaymentOutput,
  UpdatePaymentInput,
  UpdatePaymentOutput,
  WebhookActionResult,
} from "@medusajs/framework/types"
import {
  AbstractPaymentProvider,
  MedusaError,
  PaymentActions,
  PaymentSessionStatus,
} from "@medusajs/framework/utils"
import { randomUUID } from "node:crypto"

import { sameAmount, toDecimalAmount } from "../../gateways/amount"
import {
  AUTHORIZE_NET_ENVIRONMENTS,
  AuthorizeNetError,
  type AuthorizeNetEnvironment,
} from "../../gateways/authorize-net/client"
import { AuthorizeNetGateway } from "../../gateways/authorize-net/gateway"
import type { GatewayMethod, GatewayResult, GatewayTransaction, PaymentGateway } from "../../gateways/types"
import { WAYLO_PAY_MODULE } from "../../modules/waylo-pay"
import type WayloPayModuleService from "../../modules/waylo-pay/service"
import { checkCurrency, newGatewayData, readGatewayData, tryReadGatewayData, type GatewayData } from "./data"
import { sessionStatus, WEBHOOK_EVENTS, webhookAction } from "./status"

const ACH_CAPTURE_MODES = ["immediate", "deferred"] as const

export type GatewayProviderOptions = {
  api_login_id: string
  transaction_key: string
  signature_key: string
  environment: AuthorizeNetEnvironment
  ach_capture?: (typeof ACH_CAPTURE_MODES)[number]
}

type CaptureLookup = {
  retrieve(id: string, config: { select: string[] }): Promise<{ raw_amount: BigNumberRawValue | null }>
}

type SessionLookup = {
  retrieve(id: string, config: { select: string[] }): Promise<{ status: string; data: Record<string, unknown> | null }>
}

type WebhookInbox = Pick<WayloPayModuleService, "claimWebhookEvent" | "releaseWebhookEvent">

export type GatewayProviderCradle = {
  logger: Pick<Logger, "info" | "warn" | "debug" | "error">
  captureService?: CaptureLookup
  paymentSessionService?: SessionLookup
  [WAYLO_PAY_MODULE]?: WebhookInbox
}

const UNSETTLED: GatewayTransaction["state"][] = ["authorized", "captured", "held"]

type SessionView = { status: string; transId: string | null } | "missing" | null

// A transaction whose session was deleted, failed, or recorded another transaction was never
// tied to an order: an authorization whose response was lost, then retried.
const isOrphan = (transaction: GatewayTransaction, session: SessionView): boolean => {
  if (!session || !UNSETTLED.includes(transaction.state)) return false
  if (session === "missing") return true
  if (session.transId) return session.transId !== transaction.transId
  return session.status === PaymentSessionStatus.ERROR || session.status === PaymentSessionStatus.CANCELED
}

const awaitingMedusa = (result: WebhookActionResult, transaction: GatewayTransaction, session: SessionView) =>
  (result.action === PaymentActions.AUTHORIZED || result.action === PaymentActions.SUCCESSFUL) &&
  !(
    session !== null &&
    session !== "missing" &&
    session.status === PaymentSessionStatus.AUTHORIZED &&
    session.transId === transaction.transId
  )

const SCOPE = "[waylo-pay:authorize-net]"

const codes = (result: GatewayResult): string => result.errors.map(({ code }) => code).join(", ") || "none"

const isOneOf = <T extends string>(values: readonly T[], value: unknown): value is T =>
  values.some((candidate) => candidate === value)

abstract class GatewayPaymentProvider extends AbstractPaymentProvider<GatewayProviderOptions> {
  protected abstract readonly method: GatewayMethod
  protected readonly gateway_: PaymentGateway
  protected readonly logger_: GatewayProviderCradle["logger"]
  private readonly cradle_: GatewayProviderCradle

  static validateOptions(options: Record<string, unknown>): void {
    const missing = ["api_login_id", "transaction_key", "signature_key"].filter(
      (key) => typeof options?.[key] !== "string" || options[key] === ""
    )
    if (missing.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `The Waylo Pay card and ACH providers need ${missing.join(", ")}`
      )
    }
    if (!isOneOf(AUTHORIZE_NET_ENVIRONMENTS, options.environment)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "environment must be sandbox or production")
    }
    if (options.ach_capture !== undefined && !isOneOf(ACH_CAPTURE_MODES, options.ach_capture)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "ach_capture must be immediate or deferred")
    }
  }

  constructor(cradle: GatewayProviderCradle, options: GatewayProviderOptions) {
    super(cradle, options)
    GatewayPaymentProvider.validateOptions(options)
    this.cradle_ = cradle
    this.logger_ = cradle.logger
    this.gateway_ = new AuthorizeNetGateway({
      apiLoginId: options.api_login_id,
      transactionKey: options.transaction_key,
      signatureKey: options.signature_key,
      environment: options.environment,
    })
  }

  protected capturesOnAuthorize(): boolean {
    return false
  }

  private resolve<K extends Exclude<keyof GatewayProviderCradle, "logger">>(key: K): GatewayProviderCradle[K] | null {
    try {
      return this.cradle_[key] ?? null
    } catch {
      return null
    }
  }

  async initiatePayment(input: InitiatePaymentInput): Promise<InitiatePaymentOutput> {
    checkCurrency(input.currency_code)
    const data = newGatewayData(this.method, toDecimalAmount(input.amount), input.data, new Date())
    return {
      id: data.session_id ?? `wpay_${randomUUID()}`,
      data,
      status: PaymentSessionStatus.PENDING,
    }
  }

  async updatePayment(input: UpdatePaymentInput): Promise<UpdatePaymentOutput> {
    checkCurrency(input.currency_code)
    const amount = toDecimalAmount(input.amount)
    const current = readGatewayData(input.data)
    if (current.trans_id) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "An authorized payment's amount can't be changed")
    }
    return { data: { ...current, amount } }
  }

  async deletePayment(input: DeletePaymentInput): Promise<DeletePaymentOutput> {
    const data = tryReadGatewayData(input.data)
    if (!data) return { data: input.data ?? {} }
    if (data.trans_id && !data.voided && !data.captured_amount) {
      const result = await this.gateway_.void(data.trans_id).catch(() => null)
      if (result?.outcome !== "approved") {
        this.logger_.warn(`${SCOPE} Could not void transaction ${data.trans_id} of a deleted session`)
      }
    } else if (data.trans_id && !data.voided) {
      this.logger_.error(`${SCOPE} Session with captured transaction ${data.trans_id} was deleted; check it in Authorize.net`)
    }
    return { data }
  }

  async authorizePayment(input: AuthorizePaymentInput): Promise<AuthorizePaymentOutput> {
    const data = readGatewayData(input.data)
    if (data.trans_id) return this.statusFromGateway(data)

    if (this.method === "ach" && !data.ach_consent) {
      throw new MedusaError(
        MedusaError.Types.PAYMENT_AUTHORIZATION_ERROR,
        "Accept the bank debit authorization to pay by ACH"
      )
    }
    const sessionId = data.session_id ?? input.context?.idempotency_key
    if (!data.opaque_data || !sessionId) {
      throw new MedusaError(
        MedusaError.Types.PAYMENT_AUTHORIZATION_ERROR,
        "Enter your payment details again"
      )
    }

    const capture = this.capturesOnAuthorize()
    let result: GatewayResult
    try {
      result = await this.gateway_.authorize({
        method: this.method,
        amount: data.amount,
        payment: { descriptor: data.opaque_data.data_descriptor, value: data.opaque_data.data_value },
        capture,
        sessionId,
      })
    } catch (error) {
      if (!(error instanceof AuthorizeNetError)) throw error
      // The gateway may have approved it. The session is kept in error so the webhook for that
      // transaction finds it and voids the orphan.
      this.logger_.error(`${SCOPE} Authorization outcome unknown for session ${sessionId}`, error)
      return { data: { ...data, session_id: sessionId, opaque_data: null }, status: PaymentSessionStatus.ERROR }
    }

    if (result.outcome === "declined" || result.outcome === "error" || !result.transId) {
      this.logger_.info(`${SCOPE} Authorization ${result.outcome} for session ${sessionId} (codes ${codes(result)})`)
      throw new MedusaError(
        MedusaError.Types.PAYMENT_AUTHORIZATION_ERROR,
        result.outcome === "declined"
          ? this.method === "card"
            ? "The card was declined. Try another card."
            : "The bank account was declined. Try another account."
          : "The payment could not be processed. Check the details and try again."
      )
    }

    const wrongMethod =
      this.method === "card"
        ? !result.accountType || result.accountType === "eCheck"
        : !!result.accountType && result.accountType !== "eCheck"
    if (wrongMethod) {
      const voided = await this.gateway_.void(result.transId).catch(() => null)
      if (voided?.outcome !== "approved") {
        this.logger_.error(`${SCOPE} Could not void transaction ${result.transId} paid with the wrong method; refund it manually`)
      }
      throw new MedusaError(
        MedusaError.Types.PAYMENT_AUTHORIZATION_ERROR,
        this.method === "card" ? "Enter a card to pay by card" : "Enter a bank account to pay by ACH"
      )
    }

    const next: GatewayData = {
      ...data,
      session_id: sessionId,
      opaque_data: null,
      trans_id: result.transId,
      auth_code: result.authCode,
      account_last4: result.last4,
      account_type: result.accountType,
      capture_mode: capture ? "auth_capture" : "auth_only",
      captured_amount: capture && result.outcome === "approved" ? data.amount : null,
    }

    if (result.outcome === "held") {
      this.logger_.info(`${SCOPE} Transaction ${result.transId} is held for review`)
      return { data: next, status: PaymentSessionStatus.PENDING_AUTHORIZATION }
    }
    return {
      data: next,
      status: capture ? PaymentSessionStatus.CAPTURED : PaymentSessionStatus.AUTHORIZED,
    }
  }

  private async statusFromGateway(data: GatewayData): Promise<AuthorizePaymentOutput> {
    const transaction = await this.gateway_.getTransaction(data.trans_id ?? "")
    const status = sessionStatus(transaction)
    const captured =
      status === PaymentSessionStatus.CAPTURED
        ? (data.captured_amount ?? transaction.settleAmount ?? transaction.authAmount)
        : data.captured_amount
    return { data: { ...data, captured_amount: captured }, status }
  }

  private async captureAmount(captureId: string | undefined): Promise<string> {
    const captures = this.resolve("captureService")
    const capture = captureId && captures ? await captures.retrieve(captureId, { select: ["id", "raw_amount"] }) : null
    if (!capture?.raw_amount) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "Could not read the amount to capture")
    }
    return toDecimalAmount(capture.raw_amount)
  }

  async capturePayment(input: CapturePaymentInput): Promise<CapturePaymentOutput> {
    const data = readGatewayData(input.data)
    if (!data.trans_id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "This payment has no authorization to capture")
    }
    if (data.capture_mode === "auth_capture" || data.captured_amount) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This payment was already captured. Authorize.net allows one capture per authorization."
      )
    }

    const amount = await this.captureAmount(input.context?.idempotency_key)
    const result = await this.gateway_.capture({ transId: data.trans_id, amount })
    if (result.outcome === "approved") {
      return { data: { ...data, captured_amount: amount } }
    }

    const transaction = await this.gateway_.getTransaction(data.trans_id)
    const capturedAmount = transaction.settleAmount ?? amount
    if ((transaction.state === "captured" || transaction.state === "settled") && sameAmount(capturedAmount, amount)) {
      this.logger_.warn(`${SCOPE} Transaction ${data.trans_id} was already captured; recording it`)
      return { data: { ...data, captured_amount: capturedAmount } }
    }
    if (transaction.state === "captured" || transaction.state === "settled") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Transaction ${data.trans_id} was already captured for ${capturedAmount}. Capture that amount to record it.`
      )
    }
    this.logger_.warn(`${SCOPE} Capture of transaction ${data.trans_id} refused (codes ${codes(result)})`)
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `Authorize.net refused the capture (${codes(result)}). The authorization may have expired or been voided.`
    )
  }

  async cancelPayment(input: CancelPaymentInput): Promise<CancelPaymentOutput> {
    const data = readGatewayData(input.data)
    if (!data.trans_id || data.voided) return { data }

    const result = await this.gateway_.void(data.trans_id)
    if (result.outcome === "approved") return { data: { ...data, voided: true } }

    const transaction = await this.gateway_.getTransaction(data.trans_id)
    if (transaction.state === "voided") return { data: { ...data, voided: true } }
    if (transaction.state === "declined" || transaction.state === "failed") return { data }
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `Authorize.net couldn't void transaction ${data.trans_id} (${codes(result)}). If it has settled, refund it instead.`
    )
  }

  async refundPayment(input: RefundPaymentInput): Promise<RefundPaymentOutput> {
    const data = readGatewayData(input.data)
    if (!data.trans_id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "This payment has no transaction to refund")
    }
    const key = input.context?.idempotency_key ?? `refund_${data.refunds.length + 1}`
    if (data.refunds.some((refund) => refund.key === key)) return { data }

    const amount = toDecimalAmount(input.amount)
    const transaction = await this.gateway_.getTransaction(data.trans_id)

    if (transaction.state === "settled") {
      if (!transaction.account) {
        throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Transaction ${data.trans_id} has no account to refund to`)
      }
      const result = await this.gateway_
        .refund({ transId: data.trans_id, amount, account: transaction.account, reference: key })
        .catch((error: unknown) => {
          if (!(error instanceof AuthorizeNetError)) throw error
          this.logger_.error(`${SCOPE} Refund ${key} of transaction ${data.trans_id} has an unknown outcome`, error)
          throw new MedusaError(
            MedusaError.Types.UNEXPECTED_STATE,
            `The refund's outcome is unknown. Check transaction ${data.trans_id} in Authorize.net before retrying.`
          )
        })
      if (result.outcome !== "approved") {
        this.logger_.warn(`${SCOPE} Refund of transaction ${data.trans_id} refused (codes ${codes(result)})`)
        throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `Authorize.net refused the refund (${codes(result)})`)
      }
      return {
        data: { ...data, refunds: [...data.refunds, { key, trans_id: result.transId, amount, voided: false }] },
      }
    }

    const captured = data.captured_amount ?? transaction.settleAmount
    if (transaction.state === "captured" && captured && sameAmount(amount, captured) && !data.refunds.length) {
      const result = await this.gateway_.void(data.trans_id)
      if (result.outcome !== "approved") {
        this.logger_.warn(`${SCOPE} Void of unsettled transaction ${data.trans_id} refused (codes ${codes(result)})`)
        throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `Authorize.net refused to void the payment (${codes(result)})`)
      }
      return {
        data: {
          ...data,
          voided: true,
          refunds: [...data.refunds, { key, trans_id: null, amount, voided: true }],
        },
      }
    }

    if (transaction.state === "captured") {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "This payment hasn't settled yet, so only a full refund (which voids it) is possible. Partial refunds work once it settles, usually the next day for cards and a few days for ACH."
      )
    }
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      `Transaction ${data.trans_id} can't be refunded while it is ${transaction.state}`
    )
  }

  async retrievePayment(input: RetrievePaymentInput): Promise<RetrievePaymentOutput> {
    const data = readGatewayData(input.data)
    if (data.trans_id) await this.gateway_.getTransaction(data.trans_id)
    return { data }
  }

  async getPaymentStatus(input: GetPaymentStatusInput): Promise<GetPaymentStatusOutput> {
    const data = readGatewayData(input.data)
    if (!data.trans_id) return { data, status: PaymentSessionStatus.PENDING }
    return this.statusFromGateway(data)
  }

  async getWebhookActionAndData(payload: ProviderWebhookPayload["payload"]): Promise<WebhookActionResult> {
    if (!this.gateway_.verifyWebhook(payload.rawData, payload.headers)) {
      this.logger_.warn(`${SCOPE} Rejected a webhook with a missing or invalid signature`)
      return { action: PaymentActions.NOT_SUPPORTED }
    }
    const event = this.gateway_.parseWebhook(payload.rawData)
    if (!event) {
      this.logger_.warn(`${SCOPE} Ignored a signed webhook it couldn't read`)
      return { action: PaymentActions.NOT_SUPPORTED }
    }
    if (!event.transId || !WEBHOOK_EVENTS.has(event.type)) return { action: PaymentActions.NOT_SUPPORTED }

    const inbox = this.resolve(WAYLO_PAY_MODULE)
    if (!inbox) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "The payment module can't reach the wayloPay module to record webhooks"
      )
    }
    const claim = await inbox.claimWebhookEvent({
      provider: "authorize-net",
      notification_id: event.id,
      event_type: event.type,
      transaction_id: event.transId,
    })

    try {
      const transaction = await this.gateway_.getTransaction(event.transId)
      const session = await this.findSession(transaction.sessionId)
      if (isOrphan(transaction, session)) {
        await this.voidOrphan(transaction)
        return { action: PaymentActions.NOT_SUPPORTED }
      }
      const result = webhookAction(transaction)
      // A repeat is replayed only while Medusa hasn't recorded the payment yet, so a retry after a
      // failed run still lands and a delivered one is a no-op.
      if (!claim && !awaitingMedusa(result, transaction, session)) {
        this.logger_.debug(`${SCOPE} Skipped repeated webhook ${event.id}`)
        return { action: PaymentActions.NOT_SUPPORTED }
      }
      return result
    } catch (error) {
      if (claim) await inbox.releaseWebhookEvent(claim)
      throw error
    }
  }

  private async findSession(sessionId: string | null): Promise<SessionView> {
    const sessions = this.resolve("paymentSessionService")
    if (!sessionId || !sessions) return null
    try {
      const session = await sessions.retrieve(sessionId, { select: ["id", "status", "data"] })
      return { status: session.status, transId: tryReadGatewayData(session.data ?? undefined)?.trans_id ?? null }
    } catch (error) {
      if (error instanceof MedusaError && error.type === MedusaError.Types.NOT_FOUND) return "missing"
      throw error
    }
  }

  private async voidOrphan(transaction: GatewayTransaction): Promise<void> {
    const result = await this.gateway_.void(transaction.transId)
    if (result.outcome === "approved") {
      this.logger_.warn(`${SCOPE} Voided transaction ${transaction.transId}, which no payment recorded`)
      return
    }
    this.logger_.error(
      `${SCOPE} Transaction ${transaction.transId} belongs to no payment and couldn't be voided (codes ${codes(result)}). Refund it in Authorize.net.`
    )
  }
}

export class CardPaymentProviderService extends GatewayPaymentProvider {
  static identifier = "card"
  protected readonly method = "card"
}

export class AchPaymentProviderService extends GatewayPaymentProvider {
  static identifier = "ach"
  protected readonly method = "ach"
  private readonly achCapture: GatewayProviderOptions["ach_capture"]

  constructor(cradle: GatewayProviderCradle, options: GatewayProviderOptions) {
    super(cradle, options)
    this.achCapture = options.ach_capture
  }

  protected capturesOnAuthorize(): boolean {
    return this.achCapture !== "deferred"
  }
}
