---
"@waylo-commerce/company": minor
---

Add employee management: admin routes to list, add, change the role of, and remove employees, the owner rules with a per-company lock, customer group membership on add and remove, and a hook that removes the employee when their customer is deleted. An employee's `customer` is now null once the account is deleted.
