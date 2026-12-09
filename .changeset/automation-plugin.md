---
"@waylo-commerce/automation": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/types": minor
"@waylo-commerce/preset": minor
---

Add `@waylo-commerce/automation` (ADR 0018): run a signed webhook, an email or a Slack message when a store event happens, optionally only when conditions on the record match. Deliveries are logged, retried with backoff and can be retried by hand. Settings → Automations in the admin; access area `settings_automations`.
