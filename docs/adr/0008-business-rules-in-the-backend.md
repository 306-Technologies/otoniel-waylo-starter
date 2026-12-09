# 0008: Business rules live in the backend, not the storefront

Status: proposed
Date: 2026-10-19

## Context
- The B2B Starter's storefront decides whether approval is required (`modules/checkout/components/payment-button/index.tsx`), checks spending limits (`lib/util/check-spending-limit.ts`), computes approval status (`lib/util/get-cart-approval-status.ts`), picks the cart's company (`lib/data/cart.ts`), and orchestrates signup (`lib/data/customer.ts`).
- Waylo Commerce has several clients on one API: the storefront, the admin, Waylo AI, and outside integrations. A rule only the storefront applies is not applied at all.

## Decision
- Every B2B rule is enforced in a workflow step on the backend.
- Store routes return the state the UI needs so the client never recomputes a rule:
  - `GET /store/carts/:id/b2b-status` (served by the `approval` plugin): approval needed and why, request status, spending remaining, blocking reasons with stable codes.
  - Errors from blocked actions carry a stable `code` (for example `approval_required`, `spending_limit_exceeded`, `cart_locked`) and a human-readable message.
- The storefront may format and display these values, never derive them.
- Starter storefront pages are adapted as UI reference only. Starter admin screens are ported into each plugin's admin extension, typed, using the store's default currency instead of a "USD" fallback.

Rejected:
- Duplicate checks in client and server: the copies drift, as they did in the starter.
- A shared rules package run in both places: still lets a client skip it.

## Consequences
- Store routes return enough state for the UI to explain a blocked action. The reason codes are part of the API contract and versioned.
- Storefront code stays presentational, which keeps a second storefront and Waylo AI cheap.
- Risk: more round trips. The status route is one call per cart view; cache it per cart version if it shows up in profiling.
- We know it works when every rule has an API-level integration test, and the storefront has no import of a rule helper.
