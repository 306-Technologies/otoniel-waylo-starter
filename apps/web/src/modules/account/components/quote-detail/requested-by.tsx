import { placedByName } from "@/lib/util/order-row"
import type { StoreCompanyCredit, StoreQuote } from "@/types"
import type { ReactNode } from "react"

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-center justify-between gap-4 text-ui">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium">{children}</span>
  </div>
)

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")

/** Who asked for the quote, for which company and on what terms (Figma "Card/Requested by"). */
const RequestedBy = ({
  quote,
  credit,
}: {
  quote: StoreQuote
  credit: StoreCompanyCredit | null
}) => {
  const name = placedByName(quote.customer)

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-card p-5 text-card-foreground">
      <h2 className="text-lg font-semibold">Requested by</h2>
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-2xs font-semibold text-background">
          {initials(name)}
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{name}</span>
          {quote.customer?.email && (
            <span className="truncate text-xs text-muted-foreground">
              {quote.customer.email}
            </span>
          )}
        </span>
      </div>
      <hr className="border-border" />
      {quote.company?.name && <Row label="Company">{quote.company.name}</Row>}
      {credit?.status === "active" && (
        <Row label="Payment terms">Invoice · Net {credit.terms_days}</Row>
      )}
      <Row label="Quote ID">
        <span className="font-mono">#{quote.draft_order.display_id}</span>
      </Row>
    </section>
  )
}

export default RequestedBy
