import {
  StatusBadge,
  type StatusBadgeColor,
} from "@waylo-commerce/ui/components/badge"
import type { QuoteStatus } from "@/types"
const StatusTitles: Record<QuoteStatus, string> = {
  accepted: "Accepted",
  customer_rejected: "Rejected by you",
  merchant_rejected: "Declined",
  pending_merchant: "Awaiting the seller",
  pending_customer: "Awaiting your reply",
  expired: "Expired",
}

const StatusColors: Record<QuoteStatus, StatusBadgeColor> = {
  accepted: "green",
  customer_rejected: "red",
  merchant_rejected: "red",
  pending_merchant: "orange",
  pending_customer: "blue",
  expired: "grey",
}

export default function QuoteStatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <StatusBadge color={StatusColors[status]}>{StatusTitles[status]}</StatusBadge>
  )
}
