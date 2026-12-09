import type { ApprovalReason, ApprovalRequestStatus } from "./types"

type BadgeColor = "green" | "red" | "blue" | "orange" | "grey" | "purple"

export const APPROVAL_STATUS: Record<
  ApprovalRequestStatus,
  { label: string; color: BadgeColor }
> = {
  pending: { label: "Pending", color: "orange" },
  approved: { label: "Approved", color: "green" },
  rejected: { label: "Rejected", color: "red" },
  invalidated: { label: "Invalidated", color: "grey" },
  expired: { label: "Expired", color: "grey" },
}

export const APPROVAL_STATUSES = Object.keys(APPROVAL_STATUS) as ApprovalRequestStatus[]

export const isApprovalStatus = (value: string): value is ApprovalRequestStatus =>
  value in APPROVAL_STATUS

export const REASON_LABEL: Record<ApprovalReason, string> = {
  threshold: "Over the approval threshold",
  spending_limit: "Over the buyer's spending limit",
}

export { personName } from "@waylo-commerce/admin-ui"
