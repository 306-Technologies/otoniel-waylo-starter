---
"@waylo-commerce/quote": minor
"@waylo-commerce/types": minor
"@waylo-commerce/company": minor
"@waylo-commerce/preset": minor
---

Add `@waylo-commerce/quote`, ported from the B2B Starter: buyers request a quote from a cart, the merchant edits prices through native order edits and sends it, and the buyer accepts, rejects, or asks for changes. Accepting confirms the edit and converts the draft order, so stock is reserved once and `order.placed` fires. Quotes are company-scoped, gated by `quote.enabled`, expire after `quote.validity_days`, and carry messages that can point at a line. The preset registers the plugin, the company plugin exports `./membership`, and `@waylo-commerce/types` exports the quote contract types.
