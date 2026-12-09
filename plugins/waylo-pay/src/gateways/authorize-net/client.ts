import { MedusaError } from "@medusajs/framework/utils"
import type { z } from "@medusajs/framework/zod"

import {
  CreateTransactionResponseSchema,
  TransactionDetailsResponseSchema,
  type CreateTransactionResponse,
  type TransactionDetailsResponse,
} from "./schemas"

const TIMEOUT_MS = 30_000

export const AUTHORIZE_NET_ENVIRONMENTS = ["sandbox", "production"] as const

export type AuthorizeNetEnvironment = (typeof AUTHORIZE_NET_ENVIRONMENTS)[number]

const API_URLS: Record<AuthorizeNetEnvironment, string> = {
  sandbox: "https://apitest.authorize.net/xml/v1/request.api",
  production: "https://api.authorize.net/xml/v1/request.api",
}

export type AuthorizeNetCredentials = {
  apiLoginId: string
  transactionKey: string
  environment: AuthorizeNetEnvironment
}

export type Fetch = (url: string, init: RequestInit) => Promise<Response>

export type AuthorizeNetPayment =
  | { opaqueData: { dataDescriptor: string; dataValue: string } }
  | { creditCard: { cardNumber: string; expirationDate: string } }
  | {
      bankAccount: {
        accountType?: string
        routingNumber: string
        accountNumber: string
        nameOnAccount: string
        echeckType?: string
      }
    }

export type TransactionRequest = {
  transactionType:
    | "authOnlyTransaction"
    | "authCaptureTransaction"
    | "priorAuthCaptureTransaction"
    | "voidTransaction"
    | "refundTransaction"
  amount?: string
  payment?: AuthorizeNetPayment
  refTransId?: string
  invoiceNumber?: string
  sessionId?: string
}

export class AuthorizeNetError extends MedusaError {
  constructor(message: string) {
    super(MedusaError.Types.UNEXPECTED_STATE, message)
  }
}

const failureCode = (error: unknown): string => {
  if (!(error instanceof Error)) return "unknown"
  const cause: unknown = "cause" in error ? error.cause : undefined
  const code = typeof cause === "object" && cause !== null && "code" in cause ? String(cause.code) : ""
  return [error.name, code].filter(Boolean).join(" ").slice(0, 80)
}

// The JSON API is translated to XML on Authorize.net's side, so keys must follow the schema's order.
const orderedRequest = (request: TransactionRequest) => ({
  transactionType: request.transactionType,
  ...(request.amount === undefined ? {} : { amount: request.amount }),
  ...(request.payment === undefined ? {} : { payment: request.payment }),
  ...(request.refTransId === undefined ? {} : { refTransId: request.refTransId }),
  ...(request.invoiceNumber === undefined ? {} : { order: { invoiceNumber: request.invoiceNumber } }),
  ...(request.sessionId === undefined
    ? {}
    : { userFields: { userField: [{ name: "session_id", value: request.sessionId }] } }),
})

export type AuthorizeNetClient = {
  createTransaction(request: TransactionRequest): Promise<CreateTransactionResponse>
  getTransactionDetails(transId: string): Promise<TransactionDetailsResponse>
}

export function createAuthorizeNetClient(
  credentials: AuthorizeNetCredentials,
  fetchImpl?: Fetch
): AuthorizeNetClient {
  const merchantAuthentication = {
    name: credentials.apiLoginId,
    transactionKey: credentials.transactionKey,
  }

  const post = async <S extends z.ZodType>(action: string, body: unknown, schema: S): Promise<z.output<S>> => {
    let response: Response
    try {
      response = await (fetchImpl ?? fetch)(API_URLS[credentials.environment], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (error) {
      throw new AuthorizeNetError(`Authorize.net ${action} request failed (${failureCode(error)})`)
    }
    if (!response.ok) {
      throw new AuthorizeNetError(`Authorize.net ${action} returned HTTP ${response.status}`)
    }
    const text = (await response.text()).replace(/^\uFEFF/, "")
    let json: unknown
    try {
      json = JSON.parse(text)
    } catch {
      throw new AuthorizeNetError(`Authorize.net ${action} returned a body that isn't JSON`)
    }
    const parsed = schema.safeParse(json)
    if (!parsed.success) {
      throw new AuthorizeNetError(`Authorize.net ${action} returned an unexpected response`)
    }
    return parsed.data
  }

  return {
    createTransaction: (request) =>
      post(
        "createTransaction",
        { createTransactionRequest: { merchantAuthentication, transactionRequest: orderedRequest(request) } },
        CreateTransactionResponseSchema
      ),
    getTransactionDetails: (transId) =>
      post(
        "getTransactionDetails",
        { getTransactionDetailsRequest: { merchantAuthentication, transId } },
        TransactionDetailsResponseSchema
      ),
  }
}
