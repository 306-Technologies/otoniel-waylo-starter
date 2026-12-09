---
"@waylo-commerce/access-control": minor
"@waylo-commerce/types": minor
"@waylo-commerce/preset": minor
---

Add `@waylo-commerce/access-control` (ADR 0015): admin roles for merchant staff. Roles grant `view`, `edit` and `delete` per admin area, and a guard on `/admin/*` refuses changes the user's roles don't allow. Super Admin, Manager and Viewer are seeded; existing admins become Super Admins on upgrade, and users without a role get Viewer. Super Admins manage roles through `/admin/access-control/*`.
