# plugins/quick-order: bulk add, SKU lookup, CSV and reorder

No models. Store routes only: `POST /store/carts/:id/line-items/bulk`, `POST /store/quick-order/lookup`, `POST /store/quick-order/csv`, `POST /store/orders/:id/reorder`. Contract: the `Quick Order` tag in `docs/specs/openapi/store.yaml`. Design: ADR 0007.

## Rules
- Every add goes through native `addToCartWorkflow` once, so prices, stock, order rules (catalog-rules) and the approval lock apply, and a failing batch adds nothing. Never add lines another way.
- Lookups never change the cart. Bad rows come back in `errors` with a reason and their row (or CSV line) number; only the request shape is a 400.
- Only the signed-in customer's own open cart, and only their own orders: anything else is 404 (`quick-order/carts.ts`, exported as `@waylo-commerce/quick-order/carts` for saved-carts).
- A SKU matches only a published product in the cart's sales channel. Prices are one unit for the cart's region and the buyer's customer groups; the cart applies tiers.
- Limits are constants for now (200 bulk lines, 500 lookup rows, 1 MB CSV), not the `quick_order.*` settings ADR 0007 names *(verify whether merchants need them)*.
- `catalog-rules` gates `/store/quick-order*` and the reorder route like carts (sign-in, catalog-only mode).
