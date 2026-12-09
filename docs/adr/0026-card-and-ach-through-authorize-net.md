# 0026: Card and ACH through Authorize.net, called from the Waylo Pay providers

Status: proposed
Date: 2026-12-03

## Context
- [ADR 0010](0010-payments-through-waylo-pay.md) puts every payment behind one Waylo Pay provider that talks to a separate Waylo Pay service, which owns gateway choice and credentials.
- That service doesn't exist yet. The first card and ACH gateway is needed now, and the gateway that cleared certification first is Authorize.net. NMI may follow.
- Authorize.net's Accept.js turns card or bank details into a single-use nonce in the browser, so card data never reaches Medusa. The JSON API authorizes, captures once per authorization, voids before settlement, and refunds after settlement. Webhooks are signed with HMAC-SHA512 and carry a `notificationId`.
- In Medusa 2.22.0 the payment module calls a provider's `capturePayment` without the capture amount (only `data` and the capture id as `idempotency_key`), and its core webhook route answers 200 to every request and queues the body; the provider's `getWebhookActionAndData` is where the signature can be checked.

## Decision
- **Deviation from 0010:** the `waylo-pay` plugin calls Authorize.net directly, without a Waylo Pay service in between. Gateway code sits behind a small interface (`src/gateways/types.ts`), with Authorize.net in `src/gateways/authorize-net/`, so NMI or a later Waylo Pay service is a new implementation of that interface, not a provider rewrite. Credentials stay in the plugin's provider options, read from env by the preset.
- Two providers from one module, registered with id `waylo-pay`: `pp_card_waylo-pay` and `pp_ach_waylo-pay`, so regions enable card and ACH separately. They exist only when `AUTHORIZE_NET_API_LOGIN_ID` is set. `pp_invoice_waylo-pay` is unchanged.
- Card authorizes at checkout and captures later (once; a smaller amount is a partial capture). ACH authorizes and captures at checkout by default, because an eCheck authorization doesn't hold funds and a separate capture is unverified; `AUTHORIZE_NET_ACH_CAPTURE=deferred` switches ACH to authorize-then-capture.
- A refund of a settled transaction is a refund. Before settlement, a full refund voids the transaction and a partial one is refused with a message to retry after settlement.
- Capture reads its amount from the payment module's capture record (by the capture id Medusa passes), because the provider input has no amount.
- Webhooks: the provider checks the signature on the raw body before anything else, records the `notificationId` in the plugin's `waylo_pay_webhook_event` table (unique), and maps the transaction's current state from `getTransactionDetails` to a Medusa action. A repeat is skipped once the payment session shows the transaction, and replayed until then so Medusa's own retries still land. A transaction whose session is gone, failed, or holds another transaction (a lost authorize response, then a retry) is voided. The preset adds `wayloPay` to the payment module's dependencies so the provider can reach that table.
- Only references go in payment `data`: transaction id, auth code, last 4, account type, capture and refund amounts, and the ACH authorization text with its server timestamp.

Rejected:
- Accept Hosted (a redirect or iframe payment page): a headless storefront keeps its own fields with Accept.js and still never sees card data.
- The Authorize.net Node SDK: two calls and a signature check don't need it; `fetch` and `node:crypto` keep the dependency surface small.
- Trusting the webhook event type: events can arrive late or out of order, and the transaction's current state can't regress.

## Consequences
- Swapping or adding a gateway is a change in this plugin, not in a separate service, until a Waylo Pay service exists. When it does, it becomes another `PaymentGateway` implementation.
- The provider depends on Medusa 2.22.0 internals: the payment module's `captureService` and `paymentSessionService` in the provider's container, and the core webhook route. Medusa upgrades must re-check both (unit tests cover our side).
- A bad webhook signature still gets a 200 from Medusa's route; it is logged and ignored, never acted on.
- ACH returns arrive days after the debit and have no webhook; until a reconcile job exists, a returned debit shows only in Authorize.net.
- The sandbox run in `docs/integrations/authorize-net/README.md` must clear its *(verify)* list before production.
