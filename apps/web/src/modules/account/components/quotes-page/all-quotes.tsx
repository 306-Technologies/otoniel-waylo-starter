import { convertToLocale } from "@/lib/util/money"
import { placedByName } from "@/lib/util/order-row"
import {
  lastQuoteUpdate,
  QUOTE_FILTER_KEYS,
  QUOTE_FILTERS,
  quoteMatchesFilter,
  searchQuotes,
  type QuoteFilter,
} from "@/lib/util/quote-filters"
import ItemThumbs from "@/modules/account/components/item-thumbs"
import {
  FilterChip,
  SearchField,
} from "@/modules/account/components/list-toolbar"
import QuoteStatusBadge from "@/modules/account/components/quotes/quote-status-badge"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { StoreQuote } from "@/types"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { ClockIcon } from "lucide-react"
import { useMemo, useState } from "react"

const TH = "py-2 pr-4 font-medium"
const TD = "py-3 pr-4"
// Always shown; Declined only when there is one.
const ALWAYS_SHOWN: QuoteFilter[] = [
  "pending_merchant",
  "pending_customer",
  "accepted",
  "expired",
]

const units = (quote: StoreQuote) =>
  (quote.draft_order.items ?? []).reduce((sum, item) => sum + item.quantity, 0)

/**
 * The Quotes page card (Figma "Account page · Workshop · Quotes"): search, status chips, then a
 * row per quote with who asked for it and the seller's last reply.
 */
const AllQuotes = ({ quotes }: { quotes: StoreQuote[] }) => {
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<QuoteFilter | null>(null)

  const matching = useMemo(() => searchQuotes(quotes, query), [quotes, query])
  const shown = filter
    ? matching.filter((quote) => quoteMatchesFilter(quote, filter))
    : matching
  const count = (key: QuoteFilter) =>
    matching.filter((quote) => quoteMatchesFilter(quote, key)).length

  return (
    <section
      className="flex flex-col gap-3 rounded-3xl bg-card px-5 pb-4 pt-5 text-card-foreground"
      data-testid="quotes-wrapper"
    >
      <h2 className="flex items-baseline gap-2 text-lg font-semibold">
        All quotes
        <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
          {quotes.length} {quotes.length === 1 ? "quote" : "quotes"}
        </span>
      </h2>

      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          label="Search quotes"
          placeholder="Search by quote number or SKU"
          value={query}
          onChange={setQuery}
        />
        <FilterChip
          label="All"
          count={matching.length}
          active={filter === null}
          onClick={() => setFilter(null)}
        />
        {QUOTE_FILTER_KEYS.filter(
          (key) => ALWAYS_SHOWN.includes(key) || count(key) > 0
        ).map((key) => (
          <FilterChip
            key={key}
            label={QUOTE_FILTERS[key].label}
            count={count(key)}
            active={filter === key}
            onClick={() => setFilter(key)}
          />
        ))}
      </div>

      {shown.length ? (
        <div className="-mx-1 overflow-x-auto px-1">
          <table className="w-full min-w-[70rem] text-ui">
            <thead>
              <tr className="border-b border-border text-left font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
                <th className={cn(TH, "w-20")}>Quote</th>
                <th className={TH}>Requested</th>
                <th className={cn(TH, "w-40")}>Requested by</th>
                <th className={cn(TH, "w-44")}>Items</th>
                <th className={cn(TH, "w-28 text-right")}>Total</th>
                <th className={cn(TH, "w-44")}>Status</th>
                <th className={cn(TH, "w-60")}>Last update</th>
                <th className="w-28 py-2">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((quote) => {
                const order = quote.draft_order
                const itemCount = units(quote)
                return (
                  <tr
                    key={quote.id}
                    className="border-b border-border last:border-0"
                    data-testid="quote-row"
                  >
                    <td className={cn(TD, "font-mono font-medium")}>
                      #{order.display_id}
                    </td>
                    <td className={cn(TD, "whitespace-nowrap")}>
                      {formatDateAndTime(quote.created_at)}
                    </td>
                    <td className={cn(TD, "truncate")}>
                      {placedByName(quote.customer)}
                    </td>
                    <td className={TD}>
                      <span className="flex items-center gap-2.5 whitespace-nowrap text-muted-foreground">
                        <ItemThumbs items={order.items ?? []} />
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </span>
                    </td>
                    <td
                      className={cn(
                        TD,
                        "whitespace-nowrap text-right font-semibold"
                      )}
                    >
                      {convertToLocale({
                        amount: order.total,
                        currency_code: order.currency_code,
                      })}
                    </td>
                    <td className={TD}>
                      <QuoteStatusBadge status={quote.status} />
                    </td>
                    <td className={cn(TD, "whitespace-nowrap text-muted-foreground")}>
                      {lastQuoteUpdate(quote, (date) =>
                        formatDateAndTime(date)
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <LocalizedClientLink
                        href={`/account/quotes/details/${quote.id}`}
                        className="inline-block whitespace-nowrap rounded-xl border border-input bg-card px-2.5 py-1 text-ui font-semibold outline-none transition-colors hover:bg-muted focus-visible:shadow-focus"
                      >
                        See details
                      </LocalizedClientLink>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p
          className="py-6 text-center text-sm text-muted-foreground"
          data-testid="no-quotes-container"
        >
          {quotes.length
            ? "No quotes match these filters."
            : "No quotes yet. Fill a cart, then request a quote for it."}
        </p>
      )}

      <p className="flex items-center gap-2.5 rounded-xl bg-muted px-3.5 py-3 text-ui text-muted-foreground">
        <ClockIcon aria-hidden size={15} className="shrink-0" />
        The seller replies with prices for your quote. Accepting a quote places
        it as an order, until it expires.
      </p>
    </section>
  )
}

export default AllQuotes
