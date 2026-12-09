---
"@waylo-commerce/company": minor
"@waylo-commerce/b2b-settings": minor
"@waylo-commerce/types": minor
---

Add per-employee spending limits (ADR 0004). A limit has an amount, a currency, and an optional period override; periods reset at midnight in `spending.timezone`. Checkout refuses a cart that would take a buyer over their limit, counting the placement total of their non-canceled orders in that currency. `GET /store/companies/me/spending` returns limit, spent, and remaining. Merchants and company admins set limits under the owner rules. New settings: `spending.default_period`, `spending.week_starts_on`, `spending.timezone`, `spending.over_limit_action`, `spending.require_limit_currency_match`.
