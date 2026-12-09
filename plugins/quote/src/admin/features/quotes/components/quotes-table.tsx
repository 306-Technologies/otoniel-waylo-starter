import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { quotesTableAdapter } from "../tables/quotes-table-adapter"

export const QuotesTable = () => (
  <ConfigurableDataTable
    adapter={quotesTableAdapter}
    subHeading="Review and respond to quote requests from buyers."
  />
)
