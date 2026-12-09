import { PersonSection } from "@waylo-commerce/admin-ui"
import type { AdminQuote } from "../types"

export const QuoteCustomerSection = ({ quote }: { quote: AdminQuote }) => (
  <PersonSection
    title="Buyer"
    person={quote.customer}
    to={quote.customer ? `/customers/${quote.customer.id}` : undefined}
    company={
      quote.company
        ? { to: `/companies/${quote.company.id}`, name: quote.company.name }
        : null
    }
  />
)
