---
"@waylo-commerce/company": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/types": minor
---

Add sales reps: admin users assigned to companies (`/admin/companies/:id/sales-reps`, `/admin/sales-reps/me/companies`), and `POST /admin/companies/:id/draft-orders` so a company's sales rep can start a draft order for one of its buyers at the company's prices. Admin screens add a Sales reps section on the company page and a Create order action on employees. The draft order route is in the Draft orders access area.
