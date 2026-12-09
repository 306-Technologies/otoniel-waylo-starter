# 0004: Spending limits are currency-aware and enforced on the server

Status: proposed
Date: 2026-10-19

## Context
- The B2B Starter stores `spending_limit` as a bare number on the employee (default 0, meaning no limit) and a reset period on the company (`never`, `daily`, `weekly`, `monthly`, `yearly`, default `monthly`).
- Its `completeCartWorkflow.hooks.validate` hook (`workflows/hooks/validate-cart-completion.ts`) queries only `employee.spending_limit`. Without the company and orders, the helper in `utils/check-spending-limit.ts` uses the epoch as the window and zero as past spend, so the server only compares the current cart with the limit.
- Totals in different currencies are summed. Cancelled orders count. Weeks start on Sunday in the server's time zone.
- The storefront runs its own copy of the check to decide what to show.

## Decision
- A limit belongs to an employee: `amount` (big number), `currency_code`, and an optional `period` override. No limit means no row, not zero.
- Settings (tenant default, company override; keys and defaults in the settings catalogue in `docs/architecture.md`): `spending.default_period` (`none`, `daily`, `weekly`, `monthly`, `quarterly`, `yearly`; default `monthly`), `spending.week_starts_on` (default Monday), `spending.timezone`, `spending.over_limit_action` (`block` or `require_approval`; default `require_approval`).
- Spend in the period is the sum of the buyer's orders in that currency whose status isn't `canceled`, using the order total at placement. Refunds don't restore spend in Phase 1 *(verify with Waylo)*.
- A cart in a currency with no limit row passes unless `spending.require_limit_currency_match` is on (default `false`).
- Period boundaries are a pure helper in shared utils. The spend query and comparison are a step, called from `completeCartWorkflow.hooks.validate`, which throws `MedusaError` `NOT_ALLOWED` with the remaining amount.
- With `require_approval`, the step reports "over limit" to the approval policy (0005) instead of throwing.
- A store route returns limit, spent, and remaining for the UI (path set in the company spec).

Rejected:
- Fixing the starter's helper in place: the model has no currency, so the fix needs a new model anyway.
- Converting currencies: needs a rate source and rules we don't have. Revisit if a tenant sells in several currencies.
- A running total updated by subscribers: faster, but drifts on cancels and edits. A query is exact and cheap at B2B order volumes.

## Consequences
- One extra query per checkout. Revisit with an index or a cached total if a buyer has thousands of orders per period.
- Order edits after placement don't re-check the limit in Phase 1.
- Risk: time zone mistakes at period edges. Unit tests cover each period at the boundary, in a non-UTC zone.
- We know it works when a buyer with prior spend can't exceed the limit through the API, cancelled orders free up spend, and another currency's orders don't count.
