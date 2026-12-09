# plugins/waylo-pay: Waylo Pay payment providers

Payment providers for the payment module ([ADR 0010](../../docs/adr/0010-payments-through-waylo-pay.md), card and ACH in [ADR 0026](../../docs/adr/0026-card-and-ach-through-authorize-net.md)). Contracts: "Pay by invoice" in the `Companies` tag and the `Waylo Pay` tag of `docs/specs/openapi/store.yaml`. Authorize.net calls, mapping and the sandbox *(verify)* list: `docs/integrations/authorize-net/README.md`.

## Provider ids
- The `@waylo-commerce/preset` registers every provider with id `waylo-pay`: `pp_invoice_waylo-pay`, and, only when `AUTHORIZE_NET_API_LOGIN_ID` is set, `pp_card_waylo-pay` and `pp_ach_waylo-pay`. Changing an id orphans existing payments; the company plugin matches on the invoice id.
- A region offers a provider only once it is enabled on the region (Settings → Regions). The seed enables none of them.

## Pay by invoice (`pp_invoice_waylo-pay`)
- Records the payment without moving money: authorize returns `authorized` and never captures, so the order is placed unpaid. The merchant captures it in the admin once the invoice is paid; capture is the "mark as paid".
- Who may use it is not checked here. Payment providers can't see companies, so the company plugin's checkout hook refuses it (`net_terms_required`) unless the buyer's company has `active` net terms.
- Medusa's `pp_system_default` also authorizes without capturing, with none of the net terms checks. It's for tests (ADR 0010): the storefront only offers it in development, and the company plugin's checkout hook refuses it unless `NODE_ENV` is `development` or `test`.
- The PO number is the cart's `metadata.po_number`, copied to the order by Medusa. The company plugin's Invoice card (`widgets/order-invoice.tsx`) shows it on the order page with the due date. It's buyer input: show it, never trust it.

## Card and ACH (`providers/gateway`, Authorize.net)
- Gateway code stays behind `src/gateways/types.ts`; `src/gateways/authorize-net/` is the only implementation. Add NMI as another implementation, not as provider branches.
- Session `data` from the buyer is untrusted: only `opaque_data` and `ach_consent` are read, and every server-owned field is rewritten on initiate. `session_id` is trusted because Medusa 2.22.0 overwrites it after the buyer's data; re-check that on upgrade. Amount and currency come from Medusa. The ACH text must quote the session amount. The nonce is kept only until authorize. Never store or log card or bank numbers, or log nonces or webhook bodies.
- A lost authorize response (timeout, 5xx, bad body) returns `error` instead of throwing, so the session stays; the transaction's webhook then finds no payment for it and voids it.
- Card authorizes at checkout and captures once (Authorize.net allows one capture per authorization). A second capture is refused. ACH captures at checkout unless `AUTHORIZE_NET_ACH_CAPTURE=deferred`.
- Medusa 2.22.0 doesn't pass the capture amount to `capturePayment`. The provider reads it from the payment module's `captureService` by the capture id in `context.idempotency_key`. Re-check this on every Medusa upgrade.
- Refunds before settlement: a full refund voids, a partial one is refused until the transaction settles.
- Webhook URL to register: `/hooks/payment/card_waylo-pay` (one endpoint is enough). The signature is checked in `getWebhookActionAndData` before anything else, each `notificationId` is recorded in `waylo_pay_webhook_event` (the `wayloPay` module, a payment module dependency the preset adds), and the action comes from the transaction's current state, never the event type. A repeat is a no-op once the session shows the transaction authorized, and replayed until then, because Medusa's subscriber retries after a failed run and Authorize.net already got its 200. The provider also reads `paymentSessionService` from the payment module's container for this.
