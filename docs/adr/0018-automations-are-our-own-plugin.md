# 0018: Automations are our own plugin

Status: proposed
Date: 2026-11-12

## Context
- Merchants want store events to reach other systems (an ERP, a CRM, a team channel) without code: a signed webhook, an email or a Slack message when an order is placed, a quote is accepted or a company signs up.
- The community `@codee-sh/medusa-plugin-automations` covers rules and email/Slack actions, but it has no webhook action, targets Medusa 2.8, puts its routes under `/admin/mpn/*` (which would fall to the `other` access area), and depends on its own email-template plugin.
- Outbound webhooks are signed, versioned and delivered at least once (`docs/conventions/events.md`).

## Decision
- `@waylo-commerce/automation` is a core plugin (0013) with module `automation`: automations (an event, optional conditions, active flag), their actions (`webhook`, `email`, `slack`) and a delivery log.
- The events and the record fields they carry are a catalog in code (`src/automation/events.ts`). One subscriber listens to exactly those events, loads the record with Query, and records one delivery per matching action. Payloads carry the catalog's fields only.
- Sending is separate from recording: each delivery is attempted at once under a per-delivery lock, then retried by a job with backoff (1 min to 12 h, 8 attempts), then `failed` until retried by hand. A delivery keeps its id across retries. Sends run five at a time, an event runs at most 20 active automations, and pausing an automation stops its queued deliveries.
- Webhooks follow Standard Webhooks (`webhook-id`, `webhook-timestamp`, `webhook-signature`), with a secret per action shown only when it is created or rotated. URLs must be https and resolve to public addresses, the request connects only to the addresses that were checked, and redirects aren't followed. Reads show URLs only as hints.
- Email goes through Medusa's Notification module on the `email` channel, so it uses whichever email provider the store configures. Slack uses an incoming webhook URL, stored like a secret.
- Access: area `settings_automations`, `restrict_reads` (deliveries carry store and customer data) and `super_admin_writes` (an automation can send store data anywhere).

Rejected:
- Installing the community plugin: no webhook action, different Medusa version, routes outside our access catalog.
- Medusa's own workflow hooks per event: code per merchant, which 0009's tenant-settings rule forbids.

## Consequences
- A new event is a catalog entry, and its fields must exist on the entity for Query.
- Delivery is at least once. Receivers dedupe on the payload `id` (the event) or the `webhook-id` (the delivery). A redelivered event keeps its id (derived from the event name, record and emit time), so it is recorded once.
- Email actions fail with a recorded error until the store configures an email notification provider.
- Known edge cases, accepted for now *(follow-up)*: two events for one record emitted in the same millisecond share an event id, so the second is dropped (a fix needs a unique id from Medusa at emit time); replaying an event after its action was replaced can deliver it again to the new action; Medusa 2.22's notification module may send an email twice when a provider fails and then succeeds *(verify upstream)*; two saves at the same instant can exceed the 20-active limit.
- Signing secrets and Slack URLs are stored as is (HMAC needs the raw secret), and delivery payloads, which hold customer data, are kept until a retention rule is added *(verify, follow-up)*.
