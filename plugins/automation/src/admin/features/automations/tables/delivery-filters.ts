import { createSelectFilter } from "@waylo-commerce/admin-ui"
import { STATUS_LABELS } from "../labels"
import type { AutomationDeliveryStatus } from "../types"

export const DELIVERY_STATUSES: AutomationDeliveryStatus[] = [
  "pending",
  "retrying",
  "delivered",
  "failed",
]

// Only filters `GET /admin/automations/:id/deliveries` accepts.
export const deliveryFilters = [
  createSelectFilter(
    "status",
    "Status",
    DELIVERY_STATUSES.map((status) => ({
      label: STATUS_LABELS[status].label,
      value: status,
    })),
  ),
]
