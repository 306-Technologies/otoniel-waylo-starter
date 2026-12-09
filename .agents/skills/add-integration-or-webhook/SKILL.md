---
name: add-integration-or-webhook
description: Add a third-party integration, an outbound sync to an external system, or an inbound webhook endpoint. Use when connecting a new external service (ERP, payments, tax, email, 3PL), receiving callbacks from one, or syncing data to or from one.
---

# Add an integration or a webhook

An integration usually gets its own plugin (`new-plugin`). Security rules: `docs/conventions/security.md`. Outbound webhooks we send: `docs/conventions/events.md`.

## Provider spec
1. Public specs (OpenAPI or a docs export) go in `docs/integrations/<provider>/` with a short `README.md`: what the file is, the API version, where it came from. Specs under NDA or with private details stay in the private repo, never here.
2. Link the spec from `plugins/<name>/AGENTS.md`, with a line like:
   > API spec: `docs/integrations/<provider>/openapi.json` (~N lines). Never read it whole. Grep for the entity or field you need.

## Research first
Before writing code, find out which calls, fields, payloads, idempotency support, limits, and webhook signature scheme you need (`integration-researcher` agent in Claude Code). Build from the answer and resolve its *(verify)* items first. The branch also needs a security review (`security.md`), since webhooks, providers, and env changes are sensitive paths.

## Rules for every integration
- **Buyer flows never wait on the external system.** Trigger from a subscriber or job (`add-subscriber-or-job`). Failures are logged and retryable, not thrown into checkout or quote acceptance.
- **Idempotent.** Every outbound call carries a deterministic idempotency key. Every inbound event is deduped on the provider's event id.
- **Secrets.** From env through plugin options in `apps/api/medusa-config.ts` (`process.env.X`). Add the names to `apps/api/.env.template`. Never commit values or log them.
- **Typed boundaries.** Request and response types for the external API in `src/types/<provider>.ts`. Validate inbound data with Zod before using it.
- **Tenant settings, not code branches.** Per-merchant behavior is configuration with defaults.

## Outbound sync
1. A module with a client (auth, base URL, timeouts, retries) and a service. Token handling stays in the client.
2. A sync log model with a unique `idempotency_key`, status, attempts, last error, and response status. One row per attempt.
3. A workflow: fetch data, map to the provider's payload, push, write the log. The push step rethrows failures.
4. Admin routes to retry a sync and to read the logs.
5. Mapping (our shape to theirs) in its own step, unit-tested without the network.

## Inbound webhook
Routes at `src/api/webhooks/<provider>/<event>/route.ts` are outside `/admin` and `/store`, so Medusa doesn't authenticate them. You must.
1. **Verify the signature on the raw body.** Register with `bodyParser: { preserveRawBody: true, sizeLimit: "1mb" }` in `src/api/middlewares.ts`, then use the provider SDK. Reject a bad or missing signature with 400 or 401, and reject everything when the secret is unset.
2. **Store first, process later.** Insert into an inbox table with a unique provider event id, ignore duplicates, return `200` fast, process through the event bus.
3. **Make processing recoverable.** A job re-drives events stuck in `received` or failed states within a window.
4. Handle out-of-order and duplicate deliveries. Unknown event types are marked `ignored`, not errors.
5. Document the endpoint URL and the events to subscribe to in the plugin's `AGENTS.md`.

## Testing
- Unit tests for the mapper and signature verification (valid, invalid, missing).
- A duplicate-delivery test and a "secret unset" test for webhooks.
- Mock the external client. Never call a live API from tests.

## Before you call it done
- No new `any`, casts, or `@ts-ignore`.
- The plugin's `AGENTS.md` links the spec and says to grep it, not read it whole.
- The webhook rejects no signature, a wrong signature, and an unset secret. Show the test output.
- `.env.template` and `medusa-config.ts` list every new variable, and only variable names appear in the diff.

## Handoff summary (paste into the PR)
Provider and direction (in, out, both) / idempotency strategy / failure and retry behavior / env variables added (names only) / endpoint URL to register / what was tested against a sandbox.
