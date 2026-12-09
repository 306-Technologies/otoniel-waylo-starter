# Security checklist

Applies to any branch that touches webhooks, middlewares, store routes, providers, payments, auth, permissions or approvals, env templates, `medusa-config.ts`, or guardrails. Also used for a full pre-release audit. In Claude Code the `security-auditor` agent runs this list.

Every finding needs a file, a line, how it could be exploited or fail, and the fix. Skip theoretical issues the code clearly prevents.

## Webhooks (`src/api/webhooks/**`)
- Signature verified on the raw body (`bodyParser: { preserveRawBody: true }` in `src/api/middlewares.ts`), with the provider SDK or a constant-time compare. Never on re-serialized JSON.
- Rejects a missing or wrong signature (400/401), and rejects everything when the secret env var is unset.
- Replays and duplicates: event id deduped with a unique constraint, timestamp tolerance where the provider supports it.
- Returns fast and processes async. No secrets or full payloads logged.

## Auth and access (`src/api/**`)
- Every custom store route that reads or changes buyer data has `authenticate("customer", ...)`. Public store routes expose only public fields.
- The actor comes from `req.auth_context.actor_id`, never the body, query, or params. Ownership (this buyer's company owns this quote or order) is checked in a workflow step.
- B2B roles and approvals: a buyer can't act above their role or spending limit by calling the route directly. The check runs server-side for every client (storefront, admin, Waylo AI).
- Admin access: a new admin route has a named area in the access-control catalog, and secrets or logs sit in a `restrict_reads` area. Nothing under `/admin/access-control` is reachable without Super Admin except `/me`.
- No mass assignment: strict body schemas, path ids can't be overridden by the body, no client-controlled `status`, `amount`, `customer_id`, `company_id`, or access-granting `metadata`.
- Routes outside `/store` and `/admin` are unauthenticated by default and must authenticate themselves.
- Resources the caller can't see return 404, not 403.
- CORS comes from env, no wildcard in production.

## Payments and money
- Amounts are computed server-side from the cart, quote, or order. Currency comes from the region or cart.
- Every money-moving call (capture, refund, credit) is idempotent, so retries and double clicks can't double-charge.
- Refund and capture amounts are bounded by what was paid or authorized.
- Webhook-driven payment state changes are verified and handle out-of-order delivery.
- Major units everywhere. A `*100` or `/100` mismatch with a provider's minor units is Critical.

## Secrets
- No secret values in the diff, tests, fixtures, or docs. Gitleaks runs in CI; still read any hunk matching `secret|api_key|token|password|sk_live|-----BEGIN`.
- New secrets: name in `.env.template`, value read from `process.env` into plugin options in `medusa-config.ts`.
- Storefront: nothing secret behind `NEXT_PUBLIC_*`. Server-only modules for anything holding secrets.

## PII and data exposure
- No emails, names, addresses, phone numbers, tokens, or full payloads in logs, errors, or thrown messages. Ids only.
- Projections don't leak internal fields, other companies' data, or admin-only fields.

## Injection and unsafe input
- No raw SQL built with string interpolation. Parameterized only.
- No server-side fetch of user-supplied URLs, no `eval` or `new Function`, no unvalidated redirects, no `dangerouslySetInnerHTML` with untrusted content.
- File uploads have type and size limits and no path traversal.

## Guardrails
- Flag anything that loosens `.claude/settings.json` deny rules, disables a hook, weakens `scripts/guard-files.mjs`, `lefthook.yml`, or `.github/workflows/`, or commits a registry token in `.npmrc`.

## Severity
- **Critical / High**: exploitable, moves money wrongly, or leaks data. Blocks the branch.
- **Medium / Low**: defense in depth or hard to exploit.
