import { createSelectFilter } from "@waylo-commerce/admin-ui"
import { APPROVAL_STATUS, APPROVAL_STATUSES } from "../labels"

// Only filters `GET /admin/approval-requests` accepts.
export const approvalRequestFilters = [
  createSelectFilter(
    "status",
    "Status",
    APPROVAL_STATUSES.map((status) => ({
      label: APPROVAL_STATUS[status].label,
      value: status,
    })),
  ),
]
