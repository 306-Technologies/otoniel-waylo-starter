# plugins/catalog-rules: quantity rules and catalog access

Owns the `quantityRule` module: `quantity_rule` (a variant's `min_quantity` and `increment`, sold by the unit or the case) and `product_quantity_rule` (the same for every variant of a product). Also variant price tiers on native price lists. Contract: the `Quantity Rules` tag in `docs/specs/openapi/` (store and admin). Design: ADR 0024 and `docs/architecture.md` (`catalog-rules`). Also enforces `catalog.visibility` and `catalog.mode` on store routes (`api/middlewares/gate-catalog.ts`).

## Rules
- Quantities are always units. Sold by the case, `increment` is the case size. `min_quantity` is a multiple of `increment` (the schema refuses anything else), so "at least the minimum and a multiple of the increment" is the whole rule (`quantity-rules/quantities.ts`, pure, unit-tested).
- A variant follows its own rule, else its product's (`effectiveRules`, `quantity-rules/load-rules.ts`). The cart check and the store route both go through `loadEffectiveRules`; don't read either table on its own for enforcement.
- Under a product rule each variant is still counted on its own ("min 12" means 12 of size M, not 12 across sizes). Mixing variants toward one minimum isn't built *(verify Waylo wants it)*.
- The admin variant route returns only the variant's own rule (`source: variant`); the widget fetches the product's rule separately to show what it inherits.
- A cart's quantity of a variant is summed across its lines: Medusa merges same-variant adds into one line, but lines with different metadata stay apart.
- Creating a cart with items, adding and updating check only the variants they touch, so a rule set after an item was added doesn't block other changes. Checkout checks every line. Removing a line is always allowed.
- Failures are 400 `quantity_below_minimum` or `quantity_not_in_increment`, with a message that names the variant and the cart's quantity.
- Merchant edits to quotes and draft orders aren't checked: they don't run the cart workflows, and the merchant may override the rules for one deal.

## Catalog access
- Which routes are gated and how is in `docs/architecture.md` (`catalog-rules`, Middleware). The decisions and the price stripping are pure in `catalog-access/access.ts`.
- Prices are removed from the response body, not the query, so a new store route that returns prices is covered once its matcher is added to `api/middlewares.ts`.
- Only an approved buyer passes (`isApprovedBuyer`: active employee, active company), read through `getCompanyMembership` and only when the catalog is gated. A token from any other account counts as a guest, because customer sign-up is open.
- Category and collection routes have no auth of their own, so the storefront must send the buyer's token on them.

## Price tiers
- No model of our own: a tier is a native price list price with `min_quantity`/`max_quantity` and no price rules (`price-tiers/tier-prices.ts`), so carts price it natively and the price list's customer groups and dates decide who gets it. Contract: the `Price Tiers` tag.
- Never on the variant's own price set: the native "Edit prices" grid sends only currency and region prices, and Medusa deletes every other price in the set on save. The native price list editor shows our tiers as tiered prices, so both editors stay in step.
- Saving replaces one price list and currency's tiers through `batchPriceListPricesWorkflow`, reusing price IDs in quantity order (`planTierChanges`). Overlaps are refused in a step (`tierProblem`, shared with the admin form).
- `GET /store/products/:id/price-tiers` doesn't read tiers back: it prices every quantity where any of the variant's prices starts or stops through `calculated_price` with the store's context (region, customer groups, quantity), so it shows what the cart charges, whichever list wins. Under `login_to_see_prices` the gate strips `price_tiers` like other price keys.
- Admin routes are in the `price_lists` access area (`/admin/product-variants/:id/price-tiers*`), not `products`.

## Gotchas
- Medusa allows one handler per workflow hook. The company plugin owns the cart create, add, update and complete `validate` hooks; this plugin registers through `registerCartItemsCheck` from `@waylo-commerce/company/cart-checks` (`workflows/hooks/cart-items.ts`). Don't add those hooks here.
- The check runs inside Medusa's cart lock, after the approval lock check (plugin order in the preset).
- `variant_id` and `product_id` are plain columns, not module links. A deleted variant or product leaves its rule behind; it is harmless because the variant can't be added *(verify whether a cleanup subscriber is wanted)*.
- Quantity rule admin routes sit under `/admin/product-variants/:id/quantity-rule` and `/admin/products/:id/quantity-rule`, so the `products` access area covers them. Price tier routes are in `price_lists`.
