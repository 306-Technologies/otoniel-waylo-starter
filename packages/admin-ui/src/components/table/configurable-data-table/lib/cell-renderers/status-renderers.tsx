import type { HttpTypes } from "@medusajs/types"
import { StatusBadge } from "@medusajs/ui"

import type { CellRenderer } from "./registry"
import { EMPTY_CELL } from "./value-utils"

type StatusColor = "red" | "orange" | "green" | "blue" | "grey"

const PAYMENT_STATUS_COLOR: Record<string, StatusColor> = {
  captured: "green",
  refunded: "green",
  authorized: "orange",
  awaiting: "orange",
  partially_captured: "orange",
  partially_refunded: "orange",
  requires_action: "orange",
  not_paid: "red",
  canceled: "red",
  partially_authorized: "red",
}

const FULFILLMENT_STATUS_COLOR: Record<string, StatusColor> = {
  fulfilled: "green",
  shipped: "green",
  delivered: "green",
  returned: "green",
  partially_fulfilled: "orange",
  partially_shipped: "orange",
  partially_delivered: "orange",
  partially_returned: "orange",
  requires_action: "orange",
  not_fulfilled: "red",
  canceled: "red",
}

const GENERIC_STATUS_COLOR: Record<string, StatusColor> = {
  active: "green",
  published: "green",
  completed: "green",
  fulfilled: "green",
  paid: "green",
  pending: "orange",
  proposed: "orange",
  processing: "orange",
  requires_action: "orange",
  draft: "grey",
  archived: "grey",
  rejected: "red",
  failed: "red",
  canceled: "red",
}

const getStatusColors = (column: HttpTypes.AdminColumn) => {
  if (column.context === "payment" || column.field.endsWith("payment_status")) {
    return PAYMENT_STATUS_COLOR
  }

  if (
    column.context === "fulfillment" ||
    column.field.endsWith("fulfillment_status")
  ) {
    return FULFILLMENT_STATUS_COLOR
  }

  return GENERIC_STATUS_COLOR
}

export const humanizeStatus = (value: string) => {
  const label = value.replace(/_/g, " ")

  return label.charAt(0).toUpperCase() + label.slice(1)
}

export const StatusRenderer: CellRenderer = (value, _row, column) => {
  if (typeof value !== "string" || !value) {
    return EMPTY_CELL
  }

  const color = getStatusColors(column)[value] ?? "grey"

  return <StatusBadge color={color}>{humanizeStatus(value)}</StatusBadge>
}
