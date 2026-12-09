# plugins/tax: tax rules and their provider

A tax provider for Medusa's tax module (`tp_rules_waylo`) and the `tax_rule` model it reads: percentage, flat, per-unit and volume taxes per tax region, several on one line item (`docs/architecture.md`, "tax"). Contract: the `Tax Rules` tag in `docs/specs/openapi/admin.yaml`.

## Rules
- The preset registers the provider (`withTaxProviders`) with id `waylo` and the tax module dependency `query`. Providers run in the tax module's own container; `query` is how the provider reads rules, tax regions and product categories and tags. Don't query other modules' tables directly.
- A region applies the rules only while its provider is `tp_rules_waylo`. The provider also returns the region's native tax rates, like the system provider, so switching keeps them.
- Native tax lines carry a rate, never an amount, so flat, per-unit and volume taxes become `amount × 100 ÷ line subtotal` (`src/tax/calculate.ts`). Carts store rates as a single-precision `real` and Medusa doesn't round, so a converted tax is exact once rounded to cents up to about 50,000 per tax line in a two-decimal currency, and about 5,000 in a three-decimal one (KWD, BHD, OMR). Past that, a tax line can be off by one minor unit. Keep the rounding tests in `src/tax/__tests__` passing; they simulate the `real` column with `Math.fround`.
- The rate uses the line's subtotal before discounts, which is what the provider sees. With a discount, Medusa taxes the discounted amount at that rate, so a flat tax shrinks with the discount *(verify with Waylo's rules)*. Tax-inclusive prices are not supported for converted taxes *(verify)*.
- Volume tiers count units on the line: the tier with the highest `min_quantity` the line reaches prices every unit *(verify what Waylo's volume measures)*.
- Amount methods only apply to lines in the rule's `currency_code`, and skip lines whose subtotal is 0 (no rate gives an amount on nothing). Rules never tax shipping.
- Country and province tax regions both contribute rules whenever Medusa calls this provider, which it does for the country region's provider. A province region on a different provider is not separated out *(verify)*.
- `code` is required: Medusa's tax line tables need one.
- `tax_region_id` is plain text, not a module link. Medusa's delete-tax-regions workflow has no hook, so deleting a region leaves its rules behind. They never apply again (only rules of existing regions load), but `GET /admin/tax-rules` without `tax_region_id` still lists them. Accepted for now.
- The rule loader throws on a row it can't read instead of skipping it, so a bad row stops tax calculation rather than silently undertaxing.
- Volume tier amounts live in JSON as numbers, not `bigNumber`. The provider reads every amount as a JS number anyway, so this doesn't lose precision the rate conversion keeps.
- Removing or switching a provider doesn't clear tax lines already on a cart; Medusa keeps them until it works the cart's taxes out with lines from the new provider.

## Net content and per-measure rules
- `variant_measure` (same module) holds a variant's net weight in grams and net volume in millilitres. `variant_id` is plain text with a read-only link (`src/links`); a deleted variant leaves its row behind, harmless because the variant can't be added. Admin routes sit under `/admin/product-variants*`, so the `products` access area covers them.
- Medusa passes tax providers an item id, not a variant. The provider resolves it by prefix: `cali_` from `line_items` (cart), `ordli_` from `order_line_item` (order), and `variant_` as is, which is what the store product routes send for `calculated_amount_with_tax`. Only when a `per_measure` rule exists. Items it can't resolve, such as custom line items, get no per-measure tax.
- A per-measure amount is rounded half up to the currency's minor unit (`defaultCurrencies`) before it becomes a rate, because unlike entered amounts it is rarely whole cents. Like every amount method it becomes a rate on the subtotal, so lines priced at 0 pay no per-measure tax; a fully discounted line pays none either, since Medusa applies the rate to the discounted amount.
- `applies_to.product_ids` is only accepted on per-measure rules (`checkMethodFields`); the form only offers products with the chosen measure (`GET /admin/tax-rule-products`, paged, with a title search).
- Net content changes taxes, but it is part of the product: anyone with `products:edit` can change it.
