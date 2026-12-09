export type GatewayMethod = "card" | "ach"

export type OpaquePayment = { descriptor: string; value: string }

export type GatewayOutcome = "approved" | "declined" | "held" | "error"

export type GatewayError = { code: string; text: string }

export type GatewayResult = {
  outcome: GatewayOutcome
  transId: string | null
  authCode: string | null
  last4: string | null
  accountType: string | null
  errors: GatewayError[]
}

export type GatewayTransactionState =
  | "authorized"
  | "captured"
  | "settled"
  | "held"
  | "voided"
  | "declined"
  | "failed"
  | "returned"
  | "other"

export type GatewayCaptureMode = "auth_only" | "auth_capture" | "other"

export type GatewayAccount =
  | { kind: "card"; maskedNumber: string; maskedExpiry: string }
  | {
      kind: "ach"
      accountType: string
      maskedRouting: string
      maskedAccount: string
      nameOnAccount: string
      echeckType: string | null
    }

export type GatewayTransaction = {
  transId: string
  state: GatewayTransactionState
  captureMode: GatewayCaptureMode
  authAmount: string | null
  settleAmount: string | null
  sessionId: string | null
  account: GatewayAccount | null
}

export type GatewayWebhookEvent = {
  id: string
  type: string
  transId: string | null
}

export type AuthorizeInput = {
  method: GatewayMethod
  amount: string
  payment: OpaquePayment
  capture: boolean
  sessionId: string
}

export interface PaymentGateway {
  authorize(input: AuthorizeInput): Promise<GatewayResult>
  capture(input: { transId: string; amount: string }): Promise<GatewayResult>
  void(transId: string): Promise<GatewayResult>
  refund(input: { transId: string; amount: string; account: GatewayAccount; reference: string }): Promise<GatewayResult>
  getTransaction(transId: string): Promise<GatewayTransaction>
  verifyWebhook(rawBody: string | Buffer, headers: Record<string, unknown>): boolean
  parseWebhook(rawBody: string | Buffer): GatewayWebhookEvent | null
}
