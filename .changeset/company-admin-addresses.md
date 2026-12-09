---
"@waylo-commerce/company": minor
---

Add admin company address routes: list, create, update, and delete, with one default address per type and rollback on failure. Updating an address no longer implies `is_default: false` in the contract.
