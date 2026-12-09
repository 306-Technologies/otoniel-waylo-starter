import { convertToLocale } from "@/lib/util/money"
import QuoteStatusBadge from "@/modules/account/components/quotes/quote-status-badge"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { StoreQuote } from "@/types"
import { FileTextIcon } from "lucide-react"

import { OverviewCard } from "./card"

/** The latest quotes waiting on the seller or on the buyer. */
const OpenQuotes = ({ quotes }: { quotes: StoreQuote[] }) => (
  <OverviewCard
    title="Open quotes"
    link={{ href: "/account/quotes", label: "All quotes" }}
    testId="open-quotes"
  >
    {quotes.length ? (
      <ul className="flex flex-col gap-1">
        {quotes.map((quote) => {
          const order = quote.draft_order
          const units =
            order.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0
          return (
            <li key={quote.id}>
              <LocalizedClientLink
                href={`/account/quotes/details/${quote.id}`}
                className="-mx-2 flex items-center gap-3 rounded-xl p-2 outline-none hover:bg-muted focus-visible:shadow-focus"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                  <FileTextIcon aria-hidden size={16} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-sm font-semibold">
                    Quote #{order.display_id}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {convertToLocale({
                      amount: order.total,
                      currency_code: order.currency_code,
                    })}{" "}
                    · {units} {units === 1 ? "item" : "items"}
                  </span>
                </span>
                <QuoteStatusBadge status={quote.status} />
              </LocalizedClientLink>
            </li>
          )
        })}
      </ul>
    ) : (
      <p className="text-sm text-muted-foreground">No open quotes.</p>
    )}
  </OverviewCard>
)

export default OpenQuotes
