---
"@waylo-commerce/company": minor
---

Add company signup at `POST /store/companies`: a new customer (registration token) or a signed-in customer without a company creates a company and becomes its owner, in one step that rolls back on failure. The company is pending when the tenant requires approval.
