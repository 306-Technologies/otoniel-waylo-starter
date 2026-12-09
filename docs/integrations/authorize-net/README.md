# Authorize.net

Card and ACH (eCheck) payments for the `waylo-pay` plugin ([ADR 0026](../../adr/0026-card-and-ach-through-authorize-net.md)). No spec file is kept here: the public API reference is at developer.authorize.net (JSON API, `createTransactionRequest` and `getTransactionDetailsRequest`; Accept.js v1; Webhooks REST API v1). Code: `plugins/waylo-pay/src/gateways/authorize-net/` and `src/providers/gateway/`.

## Calls we make
| When | Call | Notes |
|---|---|---|
| Buyer enters card or bank details | Accept.js `Accept.dispatchData` in the browser | `cardData` or `bankData` → `opaqueData` nonce (single use, 15 minutes). Raw numbers never reach our servers. |
| Authorize (card) | `authOnlyTransaction` with `payment.opaqueData` | `userFields.session_id` = session id. No `invoiceNumber`, so Authorize.net's duplicate window (card, amount, 120 s) refuses a quick retry of a lost request. |
| Authorize (ACH) | `authCaptureTransaction` (default) or `authOnlyTransaction` (`AUTHORIZE_NET_ACH_CAPTURE=deferred`) | Default debits at checkout, so Medusa records it captured. |
| Capture | `priorAuthCaptureTransaction` with `refTransId` and `amount` | One capture per authorization. A smaller amount is the partial capture. |
| Cancel | `voidTransaction` with `refTransId` | Before settlement only. |
| Refund | `refundTransaction` with `refTransId`, `amount` and the masked payment from transaction details | Settled transactions only, within 180 days. `order.invoiceNumber` = last 20 chars of Medusa's refund id, so a retried refund inside the duplicate window is refused. Card: `creditCard.cardNumber` last 4, `expirationDate` `XXXX`. ACH: `bankAccount` with last 4 of routing and account, account type, name on account. |
| Status, webhooks, refund decisions | `getTransactionDetailsRequest` | `transactionStatus`, `transactionType`, amounts, masked payment, `userFields`. |

Sandbox `https://apitest.authorize.net/xml/v1/request.api`, production `https://api.authorize.net/xml/v1/request.api`. Credentials go in the body (`merchantAuthentication`).

## Mapping
| `transactionStatus` | Session status | Webhook action |
|---|---|---|
| `authorizedPendingCapture` | `authorized` | `authorized` |
| `capturedPendingSettlement`, `settledSuccessfully` | `captured` for an auth-and-capture, else `authorized` | `captured` for an auth-and-capture, else `authorized` |
| `FDSPendingReview`, `FDSAuthorizedPendingReview`, `underReview`, `authorizedPendingRelease` | `pending_authorization` | `pending_authorization` |
| `approvedReview` | as authorized or captured, by `transactionType` | same |
| `voided` | `canceled` | `canceled` |
| `declined`, `expired`, `failedReview`, `generalError`, `communicationError`, `settlementError`, `couldNotVoid`, `returnedItem`, `chargeback` | `error` | `failed` |
| anything else | `pending` | `not_supported` |

`createTransaction` `responseCode`: `1` approved, `2` declined, `3` error, `4` held for review. Held authorizations return `pending_authorization`, so the order is placed without a payment; `fraud.approved` later authorizes it.

Payment `data` in Medusa holds only references: `trans_id`, `auth_code`, `account_last4`, `account_type`, `capture_mode`, `captured_amount`, `voided`, `refunds`, and for ACH the buyer's `ach_consent` (text and server time). Never card or full bank numbers.

## Webhooks
- Register one endpoint: `https://<api>/hooks/payment/card_waylo-pay`, events `net.authorize.payment.*` (`authorization.created`, `authcapture.created`, `capture.created`, `priorAuthCapture.created`, `void.created`, `refund.created`, `fraud.approved`, `fraud.declined`, `fraud.held`). `ach_waylo-pay` works the same; registering both only doubles the deliveries.
- Medusa's core route answers 200 to everything and queues the body. The provider then checks `X-ANET-Signature` (`sha512=` + uppercase hex HMAC-SHA512 of the raw body with the Signature Key) with a constant-time compare before anything else. A missing or wrong signature, or no key, is logged and ignored.
- Each `notificationId` is recorded once in `waylo_pay_webhook_event` (unique). A repeat is a no-op once the payment session shows the transaction authorized, and is replayed until then: Medusa's subscriber retries a failed run, and Authorize.net won't redeliver after the core route's 200. Replays are safe because the action is state-derived and Medusa's authorize and capture return early once done. If the transaction lookup fails, the row is released. Rows are never pruned yet *(follow-up: retention job)*.
- A transaction carrying our `session_id` whose session is gone, in `error`, or holds another transaction is an orphan (its authorize response was lost and the buyer retried). The webhook voids it, or logs an error asking for a manual refund if it can't.
- The action comes from the transaction's current state (`getTransactionDetails`), not the event type, so late or out-of-order events can't move a payment back. Transactions without our `session_id` user field are ignored.

## Gotchas
- The JSON API is XML underneath: keys must follow the schema's element order. `orderedRequest` in `client.ts` builds them in order.
- Responses can start with a UTF-8 BOM; the client strips it.
- No idempotency keys. A nonce can't be reused, and the client never retries. A lost authorize response returns `error` and keeps the session, and the orphan rule above voids the transaction. A lost capture is checked against transaction details before failing. A lost refund is reported as unknown; check the transaction before retrying.
- Held (`pending_authorization`) orders rely on the `fraud.approved` webhook. If it is lost there is no reconcile job yet *(follow-up, with ACH returns)*.
- Partial refunds need a settled transaction. Before settlement only a full refund works, and it is a void.
- ACH returns (`returnedItem`) arrive days later and have no webhook. They show only in transaction details *(verify; a reconcile job is follow-up work)*.
- Sandbox eCheck amounts must be under $100. Test cards: 4111111111111111, 5424000000000015, 370000000000002 (4-digit CVV); ZIP 46282 declines. Test routing number 021000021.

## Verify in the sandbox
- *(verify)* `transactionResponse.accountType` is `eCheck` for bank payments and a card brand for cards. The card provider refuses anything that isn't a card brand; the ACH provider refuses a known card brand and lets a missing value through.
- *(verify)* Accept.js `bankData` returns an `opaqueData` that `createTransaction` accepts for eCheck, and the `echeckType` it gets (`WEB` expected).
- *(verify)* eCheck supports `authOnlyTransaction` plus `priorAuthCaptureTransaction` (needed for `AUTHORIZE_NET_ACH_CAPTURE=deferred`).
- *(verify)* After `priorAuthCaptureTransaction`, the original `transId` moves to `capturedPendingSettlement` and keeps `transactionType` `authOnlyTransaction`; the uncaptured remainder of a partial capture is released.
- *(verify)* `getTransactionDetails` returns `userFields` (one field comes back as an object, several as an array; both are handled).
- *(verify)* Refund payloads: card last 4 with `XXXX` expiry, and eCheck with last 4 of routing and account numbers.
- *(verify)* Signature key is used as UTF-8 text for the HMAC, and the header is `sha512=<HEX>`.
- *(verify)* Webhook payload `payload.id` is the transaction id for every `net.authorize.payment.*` event.
- *(verify)* Standard US accounts settle in USD only; the providers refuse other currencies.
- *(verify)* Accept.js on `http://localhost` (it may require HTTPS), and the `dispatchData` callback as a function.
- *(verify)* Without `invoiceNumber`, the default `duplicateWindow` (120 s) refuses a second authorization of the same card and amount, including a legitimate second order of the same total within two minutes (error 11).
- *(verify)* A refund carrying the same `invoiceNumber` inside the window is refused as a duplicate.
