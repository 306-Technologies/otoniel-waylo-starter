---
"@waylo-commerce/quick-order": minor
"@waylo-commerce/catalog-rules": patch
"@waylo-commerce/preset": minor
"@waylo-commerce/types": minor
---

Add the quick order plugin: validated bulk add (`POST /store/carts/:id/line-items/bulk`), SKU lookup (`POST /store/quick-order/lookup`) and CSV lookup (`POST /store/quick-order/csv`) with a row report, and reorder (`POST /store/orders/:id/reorder`). Every add goes through native add to cart. Catalog rules gate the new routes like carts.
