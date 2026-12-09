---
"@waylo-commerce/approval": minor
"@waylo-commerce/company": minor
"@waylo-commerce/b2b-settings": minor
"@waylo-commerce/types": minor
"@waylo-commerce/preset": minor
---

Add `@waylo-commerce/approval` (ADR 0005). A company buyer's cart needs approval when `approval.enabled` and the total reaches `approval.threshold_amount`, or when it goes over their spending limit and `spending.over_limit_action` is `require_approval`. The buyer requests approval, the cart is locked while pending, approvers with `approve` decide, and checkout needs an approved request that matches the cart now. Changing an approved cart invalidates it; pending requests expire after `approval.request_ttl_hours`. `GET /store/carts/:id/b2b-status` tells the storefront what checkout would refuse and why. The company plugin exposes `./cart-checks` and `./spending` so other plugins add checkout rules. Admin gets a read-only approvals list.
