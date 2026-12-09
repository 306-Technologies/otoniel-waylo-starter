import { StatusBadge } from "@medusajs/ui"
import { QUOTE_STATUS } from "../quote-status"
import type { QuoteStatus } from "../types"

export const QuoteStatusBadge = ({ status }: { status: QuoteStatus }) => (
  <StatusBadge color={QUOTE_STATUS[status].color}>
    {QUOTE_STATUS[status].label}
  </StatusBadge>
)
