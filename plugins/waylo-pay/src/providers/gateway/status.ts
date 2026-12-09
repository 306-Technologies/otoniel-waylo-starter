import type { WebhookActionResult } from "@medusajs/framework/types"
import { PaymentActions, PaymentSessionStatus } from "@medusajs/framework/utils"

import type { GatewayTransaction } from "../../gateways/types"

export const WEBHOOK_EVENTS = new Set([
  "net.authorize.payment.authorization.created",
  "net.authorize.payment.authcapture.created",
  "net.authorize.payment.capture.created",
  "net.authorize.payment.priorAuthCapture.created",
  "net.authorize.payment.void.created",
  "net.authorize.payment.refund.created",
  "net.authorize.payment.fraud.approved",
  "net.authorize.payment.fraud.declined",
  "net.authorize.payment.fraud.held",
])

export function sessionStatus(transaction: GatewayTransaction): PaymentSessionStatus {
  switch (transaction.state) {
    case "authorized":
      return PaymentSessionStatus.AUTHORIZED
    case "captured":
    case "settled":
      return transaction.captureMode === "auth_capture"
        ? PaymentSessionStatus.CAPTURED
        : PaymentSessionStatus.AUTHORIZED
    case "held":
      return PaymentSessionStatus.PENDING_AUTHORIZATION
    case "voided":
      return PaymentSessionStatus.CANCELED
    case "declined":
    case "failed":
    case "returned":
      return PaymentSessionStatus.ERROR
    default:
      return PaymentSessionStatus.PENDING
  }
}

// The action comes from the transaction's current state, not the event, so a late or repeated
// event can't move a payment backwards. Captures Medusa started map to authorized, which Medusa
// treats as a no-op for a payment it already has; only an auth-and-capture reports captured.
export function webhookAction(transaction: GatewayTransaction): WebhookActionResult {
  if (!transaction.sessionId) return { action: PaymentActions.NOT_SUPPORTED }
  const data = {
    session_id: transaction.sessionId,
    amount: transaction.settleAmount ?? transaction.authAmount ?? "0",
  }
  switch (sessionStatus(transaction)) {
    case PaymentSessionStatus.AUTHORIZED:
      return { action: PaymentActions.AUTHORIZED, data }
    case PaymentSessionStatus.CAPTURED:
      return { action: PaymentActions.SUCCESSFUL, data }
    case PaymentSessionStatus.CANCELED:
      return { action: PaymentActions.CANCELED, data }
    case PaymentSessionStatus.ERROR:
      return { action: PaymentActions.FAILED, data }
    case PaymentSessionStatus.PENDING_AUTHORIZATION:
      return { action: PaymentActions.PENDING_AUTHORIZATION, data }
    default:
      return { action: PaymentActions.NOT_SUPPORTED }
  }
}
