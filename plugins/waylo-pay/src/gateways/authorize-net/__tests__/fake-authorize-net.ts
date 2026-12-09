import { createHmac } from "node:crypto"

export type SentTransaction = {
  transactionType: string
  amount?: string
  payment?: Record<string, Record<string, string>>
  refTransId?: string
  order?: { invoiceNumber: string }
  userFields?: { userField: { name: string; value: string }[] }
}

type SentBody = {
  createTransactionRequest?: {
    merchantAuthentication: { name: string; transactionKey: string }
    transactionRequest: SentTransaction
  }
  getTransactionDetailsRequest?: { transId: string }
}

export type Handlers = {
  create?: (request: SentTransaction) => unknown
  details?: (transId: string) => unknown
}

const OK = { resultCode: "Ok", message: [{ code: "I00001", text: "Successful." }] }

export const approved = (transId: string, extra: Record<string, unknown> = {}) => ({
  transactionResponse: {
    responseCode: "1",
    authCode: "ABC123",
    transId,
    accountNumber: "XXXX1111",
    accountType: "Visa",
    ...extra,
  },
  messages: OK,
})

export const declined = (transId: string) => ({
  transactionResponse: {
    responseCode: "2",
    transId,
    errors: [{ errorCode: "2", errorText: "This transaction has been declined." }],
  },
  messages: { resultCode: "Error", message: [{ code: "E00027", text: "The transaction was unsuccessful." }] },
})

export const held = (transId: string) => ({
  transactionResponse: { responseCode: "4", transId, accountNumber: "XXXX1111", accountType: "Visa" },
  messages: OK,
})

export const failed = (code: string) => ({
  transactionResponse: { responseCode: "3", transId: "0", errors: [{ errorCode: code, errorText: "Refused." }] },
  messages: { resultCode: "Error", message: [{ code: "E00027", text: "The transaction was unsuccessful." }] },
})

export const details = (transaction: Record<string, unknown> = {}) => ({
  transaction: {
    transId: "60001",
    transactionType: "authOnlyTransaction",
    transactionStatus: "authorizedPendingCapture",
    authAmount: 100.5,
    settleAmount: 0,
    payment: { creditCard: { cardNumber: "XXXX1111", expirationDate: "XXXX" } },
    userFields: { userField: { name: "session_id", value: "payses_01TEST000000000000000001" } },
    ...transaction,
  },
  messages: OK,
})

export function fakeAuthorizeNet(handlers: Handlers) {
  const sent: SentBody[] = []
  const fetchMock = jest.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
    const body: SentBody = JSON.parse(String(init?.body))
    sent.push(body)
    const transaction = body.createTransactionRequest?.transactionRequest
    const transId = body.getTransactionDetailsRequest?.transId
    const answer = transaction ? handlers.create?.(transaction) : transId ? handlers.details?.(transId) : undefined
    if (answer === undefined) throw new Error("Unexpected Authorize.net call")
    return new Response(`﻿${JSON.stringify(answer)}`, { status: 200 })
  })
  const transactions = () =>
    sent.flatMap((body) => (body.createTransactionRequest ? [body.createTransactionRequest.transactionRequest] : []))
  return { sent, transactions, fetchMock }
}

export const SIGNATURE_KEY = "test-signature-key"

export const sign = (body: string, key = SIGNATURE_KEY) =>
  `sha512=${createHmac("sha512", key).update(body).digest("hex").toUpperCase()}`

export const notification = (notificationId: string, eventType: string, transId = "60001") =>
  JSON.stringify({
    notificationId,
    eventType,
    eventDate: "2026-12-03T10:00:00.000Z",
    webhookId: "webhook-1",
    payload: { responseCode: 1, authAmount: 100.5, entityName: "transaction", id: transId },
  })
