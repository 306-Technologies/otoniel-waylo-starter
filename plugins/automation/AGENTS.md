# plugins/automation: event automations and outbound webhooks

Owns the `automation` module (`automation`, `automation_action`, `automation_delivery`, `automation_delivery_attempt`). Contract: the `Automations` operations in `docs/specs/openapi/`, webhook body `AutomationWebhookPayload`. Design: ADR 0018. Access area `settings_automations` (reads need view, writes are Super Admin only).

## Rules
- `src/automation/events.ts` is the catalog: which events run automations, the entity Query loads, and the fields payloads and conditions use. The subscriber listens to exactly these names. Every listed event must carry the record's `id`.
- Recording and sending are separate workflows. `trigger-automations` writes `pending` deliveries; `deliver-automation-delivery` makes one attempt under the lock `automation-delivery:<id>` and records it. Never send from a route or subscriber directly.
- Webhook signatures follow Standard Webhooks; `webhook-id` is the delivery id and stays the same on retries. The unit test pins the spec's test vector; don't change the signing input.
- Secrets never leave through a read: projections omit `secret`, and webhook and Slack URLs show only as `url_hint` / `webhook_url_hint` (receivers often treat the URL as the credential). Only create, update (new actions) and rotate return a secret. An update that omits a URL keeps the stored one.
- Outbound URLs go through `checkOutboundUrl` on save and before every send (https, public addresses only, IPv4 embedded in IPv6 included), and `nodeTransport` connects through `guardedLookup`, so the checked address is the one dialled. No redirects. `AUTOMATION_ALLOW_PRIVATE_URLS=true` is for local development and tests, and is ignored in production.
- The subscriber rethrows when recording fails (DB-only and deduped by event id, so the event bus retry is safe), but never when sending fails. Failed sends are retried by `retry-automation-deliveries` (every minute, 50 due deliveries, five at a time, 45 s budget, backoff in `src/automation/backoff.ts`). At most 20 active automations per event. A paused automation's queued deliveries fail instead of sending; tests still send.
- Every attempt writes an `automation_delivery_attempt` row (the delivery log). After `PAUSE_AFTER_FAILED_DELIVERIES` (5) non-test deliveries in a row end `failed`, the automation is paused (`paused_at`, `paused_reason`) and an admin feed notification is sent. Attempts that were tried count; a paused automation or a removed action doesn't. A delivery resets the count. Turning `is_active` back on clears the pause and re-queues the deliveries that failed with `PAUSED_DELIVERY_ERROR` after `paused_at`. The count updates under `automation:<id>`, taken after `automation-delivery:<id>`; keep that order. The pause alert is a feed notification, so only staff with `settings_notifications` access see it.
- Event ids come from the event name, record id and emit time (`eventIdFor`), so a redelivered event is recorded once. Email idempotency keys are per delivery, not per attempt: Medusa re-sends a key only if its earlier attempt failed.
- Slack text escapes `&`, `<` and `>` in substituted values, because buyers choose some of them (names).
- Logs carry ids only. Payloads hold customer data.

## Gotchas
- `record-automation-attempt` has no compensation on purpose: a sent request can't be undone, and rolling the delivery back would send it again. Updates and manual retries take locks (`automation:<id>`, `automation-delivery:<id>`).
- `.gitleaks.toml` allowlists the Standard Webhooks test vector in `signature.unit.spec.ts` only. Other tests generate secrets at runtime.
- Medusa's plugin build drops any folder named `test`, `unit-tests` or `integration-tests` under `src`, so a route at `.../test` silently 404s. The test endpoint is `send-test`.
- Step output is serialized between steps: pass times as ISO strings, not `Date`.
- Medusa lint treats every file in `src/jobs/` as a job, `_`-prefixed helpers included. The retry job's logic lives in `src/automation/retry-due-deliveries.ts`.
- Email actions need an email notification provider; without one each attempt fails with the provider error recorded on the delivery.
- Locally, integration tests and a running `pnpm dev:api` share Redis queues, so the dev server can take a test's events. Run integration tests with `REDIS_URL=` (CI has no Redis).
