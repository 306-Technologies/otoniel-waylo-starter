import {
  StepMarker,
  type StepState,
} from "@/modules/account/components/order-detail/order-progress"
import type { StoreQuote } from "@/types"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { formatDateAndTime } from "@waylo-commerce/utils"

type Step = { label: string; detail: string; state: StepState }

const lastSellerReply = (quote: StoreQuote) =>
  quote.messages
    .filter((message) => message.admin_id)
    .map((message) => message.created_at)
    .sort()
    .at(-1)

const steps = (quote: StoreQuote): Step[] => {
  const replied = lastSellerReply(quote)
  const requested: Step = {
    label: "Requested",
    detail: formatDateAndTime(quote.created_at),
    state: "done",
  }
  const review = (state: StepState, detail: string): Step => ({
    label: "Seller review",
    detail,
    state,
  })
  const decision = (state: StepState, detail: string): Step => ({
    label: "Your decision",
    detail,
    state,
  })
  const order = (state: StepState, detail: string): Step => ({
    label: "Order",
    detail,
    state,
  })
  const reviewed = review(
    "done",
    replied ? `Replied ${formatDateAndTime(replied)}` : "Priced"
  )

  switch (quote.status) {
    case "pending_merchant":
      return [
        requested,
        review("current", "The seller prices your quote"),
        decision("todo", "Accept, or ask for changes"),
        order("todo", "Placed at the quoted prices"),
      ]
    case "pending_customer":
      return [
        requested,
        reviewed,
        decision(
          "current",
          quote.expires_at
            ? `Accept by ${formatDateAndTime(quote.expires_at)}`
            : "Accept, or ask for changes"
        ),
        order("todo", "Placed at the quoted prices"),
      ]
    case "accepted":
      return [
        requested,
        reviewed,
        decision("done", "Accepted"),
        order(
          "done",
          quote.accepted_at
            ? `Placed ${formatDateAndTime(quote.accepted_at)}`
            : "Placed"
        ),
      ]
    case "customer_rejected":
      return [
        requested,
        reviewed,
        decision("canceled", "You rejected it. You can still ask for changes."),
      ]
    case "merchant_rejected":
      return [requested, review("canceled", "The seller declined it")]
    case "expired":
      return [
        requested,
        reviewed,
        decision(
          "canceled",
          quote.expires_at
            ? `Expired ${formatDateAndTime(quote.expires_at)}`
            : "Expired"
        ),
      ]
  }
}

/** Where the quote is, from request to order (Figma "Card/Status"). */
const QuoteStatus = ({ quote }: { quote: StoreQuote }) => {
  const list = steps(quote)

  return (
    <section className="flex flex-col gap-1.5 rounded-3xl bg-card p-5 text-card-foreground">
      <h2 className="text-lg font-semibold">Status</h2>
      <ol aria-label="Quote progress">
        {list.map((step, index) => {
          const last = index === list.length - 1
          return (
            <li
              key={step.label}
              className="flex gap-3"
              aria-current={step.state === "current" ? "step" : undefined}
            >
              <span className="flex flex-col items-center gap-1">
                <StepMarker state={step.state} />
                {!last && (
                  <span
                    className={cn(
                      "w-0.5 flex-1",
                      step.state === "done" ? "bg-foreground" : "bg-border"
                    )}
                  />
                )}
              </span>
              <span className={cn("flex flex-col", !last && "pb-4")}>
                <span
                  className={cn(
                    "text-sm",
                    step.state === "todo"
                      ? "font-medium text-muted-foreground"
                      : "font-semibold"
                  )}
                >
                  {step.label}
                </span>
                <span className="text-xs text-muted-foreground">
                  {step.detail}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export default QuoteStatus
