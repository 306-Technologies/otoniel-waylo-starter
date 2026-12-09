# 0010: Payments go through a single Waylo Pay provider

Status: proposed; card and ACH amended by [0026](0026-card-and-ach-through-authorize-net.md) (the plugin calls the gateway directly until a Waylo Pay service exists)
Date: 2026-10-19

## Context
- Waylo Commerce takes payments only through Waylo Pay.
- Medusa's payment module supports custom providers by extending `AbstractPaymentProvider`. In 2.21.2 the abstract methods are `initiatePayment`, `updatePayment`, `deletePayment`, `authorizePayment`, `capturePayment`, `refundPayment`, `retrievePayment`, `cancelPayment`, `getPaymentStatus`, and `getWebhookActionAndData`. Account holder and saved payment method methods are optional.
- Providers are registered in the payment module's options and enabled per region. The provider ID is `pp_<identifier>_<id>`. Inbound webhooks arrive at `/hooks/payment/<identifier>_<id>` and are processed by a core subscriber with retries.
- `completeCartWorkflow` creates the order and reserves inventory, then authorizes the payment session as its last step. A failed authorization compensates the order and reservations. A session returning `pending_authorization` lets the order be placed without a payment record, for flows settled later by webhook.
- There is no store route for saved payment methods, and no native net terms or invoicing.
- B2B payment timing for quoted, backordered, and preorder orders is not decided yet.

## Decision
- Build one payment provider module, `@waylo-commerce/waylo-pay`. It talks to Waylo Pay only. Gateway choice, gateway credentials, and card data stay inside Waylo Pay; Medusa stores only Waylo Pay references.
- Implement all abstract methods, webhook mapping (authorized, captured, failed, canceled), account holders, and saved payment methods. Add `GET /store/payment-methods` and `DELETE /store/payment-methods/:id` for saved methods.
- Webhook handling is idempotent on the Waylo Pay event ID. Signatures are verified before any action.
- No other payment provider plugin is installed. Medusa's system provider (`pp_system_default`) is used only in tests.
- Payment timing is a tenant setting once decided. Until then: standard orders authorize at checkout and capture at fulfillment. Accepted quotes pay on the converted order's payment collection through `POST /store/orders/:id/payment-sessions/:session_id/authorize`, which runs core `authorizePaymentSessionForOrderWorkflow` (quote flow in `docs/architecture.md`).

Rejected:
- One Medusa provider per gateway: puts gateway logic and credentials in commerce, and Waylo Pay already abstracts them.
- Using a community gateway plugin: payments go only through Waylo Pay.

## Consequences
- Swapping or adding a gateway is a Waylo Pay change, not a commerce change.
- Pay-later flows rely on `pending_authorization` and webhooks, which need end-to-end tests in the sandbox.
- Net terms and invoicing need their own design in Phase 2, unless the kickoff decision brings them into Phase 1.
- Risk: authorization holds expire before capture for slow-shipping or backordered orders. The payment timing decision must cover reauthorization.
- We know it works when authorize, capture, partial refund, and cancel pass in the sandbox, a duplicate webhook is a no-op, and no card data appears in Medusa or its logs.
