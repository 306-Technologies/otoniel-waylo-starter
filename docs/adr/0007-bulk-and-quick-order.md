# 0007: Bulk add is validated, and quick order is built new

Status: proposed
Date: 2026-10-19

## Context
- The B2B Starter's `POST /store/carts/:id/line-items/bulk` passes an items array to native `addToCartWorkflow`, which already accepts several items. Its validator is `quantity: z.number()`, so zero, negative, and fractional quantities pass.
- There is no quick order by SKU, CSV upload, or reorder from a past order. These are standard B2B buying flows.
- Minimum order quantity and case pack aren't modelled anywhere yet. Where they live is a kickoff decision.

## Decision
- Bulk add: `POST /store/carts/:id/line-items/bulk` in the `quick-order` plugin. Body: up to `quick_order.max_bulk_lines` items (setting, default 200), each `variant_id` and a positive integer `quantity`. Calls native `addToCartWorkflow` once, so pricing, inventory, and the approval lock (0005) apply.
- Quantity rules: a step checks minimum order quantity and case pack multiples once those attributes exist. Behaviour on a violation is `quick_order.quantity_rule_violation`: `reject` (default) or `round_up`.
- SKU entry: `POST /store/quick-order/lookup` takes SKUs and quantities, returns matched variants with price and availability, and unmatched rows with reasons. The client then calls bulk add.
- CSV upload: same lookup step behind a file upload. Limits are settings (default 500 rows, 1 MB). Returns a row-level report; nothing is added until the buyer confirms.
- Reorder: `POST /store/orders/:id/reorder` resolves the order's lines to current variants and prices, skipping discontinued ones, and adds them with bulk add.
- Only variants in the cart's sales channel resolve.

Rejected:
- Keep the starter's route as is: invalid quantities reach the workflow.
- Add straight from CSV in one call: a bad file would half-fill the cart with no chance to review.
- Client-side SKU lookup through product search: would expose pricing logic to the client and duplicate it for Waylo AI.

## Consequences
- One add-to-cart path for every entry point.
- CSV parsing runs on the server with size limits, so a large upload can't exhaust memory.
- Follow-up: MOQ and case pack checks are decided in ADR 0024 (`catalog-rules`). Quick order inherits them through `addToCartWorkflow`.
- We know it works when a mixed CSV adds only the confirmed good rows, invalid quantities are rejected, and bulk add on a cart pending approval fails.
