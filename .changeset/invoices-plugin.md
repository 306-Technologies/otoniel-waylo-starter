---
"@waylo-commerce/invoices": minor
"@waylo-commerce/preset": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/types": minor
---

Add `@waylo-commerce/invoices`: an invoice PDF for every placed order, with sequential, gap-free numbers, stored through the file module and generated again when the order changes. Merchants set the seller details, logo, number prefix, next number and notes under Settings > Invoices (new `settings_invoices` access area). The order page gets an Invoice card to download or regenerate it, and buyers download theirs from the storefront's order page. Adds `GET|POST /admin/orders/:id/invoice`, `GET /admin/orders/:id/invoice/pdf`, `GET|POST /admin/invoice-settings`, `GET /store/orders/:id/invoice`, `GET /store/orders/:id/invoice/pdf` and the `invoice.issued` event.
