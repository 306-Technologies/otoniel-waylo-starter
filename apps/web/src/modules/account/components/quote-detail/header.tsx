import {
  acceptQuote,
  rejectQuote,
  requestQuoteChanges,
} from "@/lib/data/quotes"
import QuoteStatusBadge from "@/modules/account/components/quotes/quote-status-badge"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { PromptModal } from "@/modules/common/components/prompt-modal"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { CheckIcon } from "lucide-react"
import { useState, type FC } from "react"
import { useQuoteDetail } from "./use-quote-detail"

const SECONDARY =
  "rounded-xl border border-input bg-card px-3.5 py-2 text-ui font-semibold outline-none transition-colors hover:bg-muted focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50"
const PRIMARY =
  "flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-ui font-semibold text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50"

// Typed as FC: the route names these in its staticData, so inferring them from its loader
// data would be circular.

/** "Quote #5". */
export const QuoteTitle: FC = () => {
  const detail = useQuoteDetail()
  return detail ? <>Quote #{detail.quote.draft_order.display_id}</> : null
}

export const QuoteBadge: FC = () => {
  const detail = useQuoteDetail()
  return detail ? <QuoteStatusBadge status={detail.quote.status} /> : null
}

/** "Requested Nov 26, 2026 at 2:52 pm · 17 lines · 84 items". */
export const QuoteSubtitle: FC = () => {
  const detail = useQuoteDetail()
  if (!detail) return null
  const lines = detail.preview.items ?? []
  const units = lines.reduce((sum, line) => sum + line.quantity, 0)
  return (
    <>
      Requested {formatDateAndTime(detail.quote.created_at)} · {lines.length}{" "}
      {lines.length === 1 ? "line" : "lines"} · {units}{" "}
      {units === 1 ? "item" : "items"}
    </>
  )
}

type Action = "accept" | "reject" | "changes"

/**
 * What the buyer can do with the quote now: accept, reject or ask for changes once the seller
 * has replied, or open the order once it's accepted. Hidden without `shop`; the backend checks
 * every call.
 */
export const QuoteActions: FC = () => {
  const detail = useQuoteDetail()
  const [pending, setPending] = useState<Action | null>(null)
  if (!detail) return null
  const { quote, canAct, customerId } = detail

  const run = (action: Action, call: (id: string) => Promise<unknown>) => {
    setPending(action)
    call(quote.id)
      .catch((error: Error) => toast.error(error.message))
      .finally(() => setPending(null))
  }

  if (quote.status === "accepted") {
    // The order page only opens a buyer's own orders.
    return quote.customer_id === customerId ? (
      <LocalizedClientLink
        href={`/account/orders/details/${quote.draft_order_id}`}
        className={PRIMARY}
      >
        View order
      </LocalizedClientLink>
    ) : null
  }

  const canAskForChanges =
    canAct &&
    (quote.status === "pending_customer" ||
      quote.status === "customer_rejected")
  const canDecide = canAct && quote.status === "pending_customer"

  return (
    <>
      {canAskForChanges && (
        <PromptModal
          title="Ask for changes?"
          description="The quote goes back to the seller. Say what you need changed in a message."
          handleAction={() => run("changes", requestQuoteChanges)}
          isLoading={pending === "changes"}
        >
          <button type="button" className={SECONDARY}>
            Ask for changes
          </button>
        </PromptModal>
      )}
      {canDecide && (
        <>
          <PromptModal
            title="Reject quote?"
            description="You can still ask for changes until the quote expires."
            handleAction={() => run("reject", rejectQuote)}
            isLoading={pending === "reject"}
          >
            <button type="button" className={SECONDARY}>
              Reject
            </button>
          </PromptModal>
          <PromptModal
            title="Accept quote?"
            description="Accepting places the order at the quoted prices. This can't be undone."
            handleAction={() => run("accept", acceptQuote)}
            isLoading={pending === "accept"}
          >
            <button
              type="button"
              className={PRIMARY}
              data-testid="accept-quote-button"
            >
              <CheckIcon aria-hidden size={14} />
              Accept quote
            </button>
          </PromptModal>
        </>
      )}
    </>
  )
}
