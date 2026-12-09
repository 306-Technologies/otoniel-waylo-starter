import { createSelectFilter } from "@waylo-commerce/admin-ui"
import { QUOTE_STATUS, QUOTE_STATUSES } from "../quote-status"

// Only filters `GET /admin/quotes` accepts.
export const quoteFilters = [
  createSelectFilter(
    "status",
    "Status",
    QUOTE_STATUSES.map((status) => ({
      label: QUOTE_STATUS[status].label,
      value: status,
    })),
  ),
]
