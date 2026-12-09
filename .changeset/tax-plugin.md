---
"@waylo-commerce/tax": minor
"@waylo-commerce/preset": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/types": minor
---

Add the tax plugin: a tax provider (`tp_rules_waylo`) that applies percentage, flat, per-unit and volume tax rules per tax region, every matching rule as its own tax line, targeted by product type, category or tag. Merchants manage the rules under Settings > Tax Regions > Tax rules, with `GET|POST /admin/tax-rules` and `GET|POST|DELETE /admin/tax-rules/:id` in the new `tax_rules` access area. The preset registers the provider; a region applies the rules once it uses it.
