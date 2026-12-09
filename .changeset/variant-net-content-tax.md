---
"@waylo-commerce/tax": minor
"@waylo-commerce/access-control": patch
"@waylo-commerce/types": minor
"@waylo-commerce/mcp": patch
---

Add variant net content (net weight in grams, net volume in millilitres) with a Net content card on the variant page and `/admin/product-variants/:id/net-content`, and a `per_measure` tax rule method that charges an amount per X g or per X ml of the variant's net content times the quantity. Per-measure rules can target products directly; the rule form only lists products that have the chosen measure (`GET /admin/tax-rule-products`, in the Tax rules access area).
