---
"@waylo-commerce/import": minor
"@waylo-commerce/types": minor
"@waylo-commerce/mcp": patch
---

Add `GET /admin/imports/:id/products/:product_id`, which returns a product with the data read from the file, and `POST /admin/imports/:id/products/remove`, which takes products out of a previewed import. The import page gains a product drawer, row selection with a Remove command, notes as tooltips, a reworked summary and linked settings.
