---
"@waylo-commerce/company": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/types": minor
---

Enforce net terms: each order paid by invoice gets a due date when it's placed, `GET /admin/companies/:id/credit/balance` works out the open balance and outstanding invoices from the orders' captured payments, and checkout refuses invoice orders while one is overdue (`net_terms_overdue`) or over the credit limit (`credit_limit_exceeded`). The company page shows the open balance, credit left and outstanding invoices. The Net terms access area now restricts reads; a migration gives its view to every role that can view companies or change net terms, so nobody loses access on upgrade. Fully paid orders are marked settled so balances stay fast, net terms can't be removed or moved to another currency while invoices are unpaid (`net_terms_open_invoices`), and Medusa's test payment provider is refused at checkout outside development and tests.
