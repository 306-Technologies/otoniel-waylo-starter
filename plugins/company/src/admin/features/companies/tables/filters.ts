import { createSelectFilter } from "@waylo-commerce/admin-ui"

// Only filters `GET /admin/companies` accepts.
export const companyFilters = [
  createSelectFilter("status", "Status", [
    { label: "Active", value: "active" },
    { label: "Pending approval", value: "pending" },
    { label: "Suspended", value: "suspended" },
  ]),
]
