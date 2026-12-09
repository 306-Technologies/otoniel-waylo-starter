---
"@waylo-commerce/admin-ui": minor
"@waylo-commerce/utils": minor
"@waylo-commerce/preset": patch
"@waylo-commerce/company": patch
---

Add `@waylo-commerce/admin-ui` for admin components that `@medusajs/dashboard/components` doesn't export: `PageHeader` and `Field`. Add `formatAddressLines` to `@waylo-commerce/utils`. The preset pre-bundles the new package, and the company admin uses them in place of its local copies, with Medusa's `NoRecords` for empty sections.
