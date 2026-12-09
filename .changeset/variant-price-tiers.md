---
"@waylo-commerce/catalog-rules": minor
"@waylo-commerce/access-control": patch
"@waylo-commerce/types": minor
"@waylo-commerce/mcp": patch
---

Add variant price tiers: quantity breaks kept as native price list prices with `min_quantity` and `max_quantity`, so carts apply them natively. Merchants edit them from a Price tiers section on the variant page (`GET|POST /admin/product-variants/:id/price-tiers`, in the price lists access area). `GET /store/products/:id/price-tiers` returns each variant's unit price per quantity range for the buyer's region and customer groups, and the storefront shows them as a volume pricing table on the product page and prices each row by its quantity.
