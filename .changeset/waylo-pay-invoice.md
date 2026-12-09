---
"@waylo-commerce/waylo-pay": minor
"@waylo-commerce/preset": minor
"@waylo-commerce/company": minor
"@waylo-commerce/types": minor
---

Add pay by invoice: the `waylo-pay` plugin's offline provider (`pp_invoice_waylo-pay`) places the order with its payment authorized and not captured, and the preset registers it. Checkout refuses it with `net_terms_required` unless the buyer's company has active net terms. `GET /store/companies/me/credit` tells the storefront whether to offer it, and the order page shows the buyer's PO number from `metadata.po_number`.
