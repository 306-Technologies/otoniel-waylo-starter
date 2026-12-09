import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { DocumentText } from "@medusajs/icons"
import { QuotesTable } from "../../features/quotes/components/quotes-table"

// Widgets can be added to this page in the `quote.list` zone.
const QuotesPage = () => (
  <LayoutComposer
    widgetsZonePrefix="quote.list"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <LayoutComposer.Entry id="QuotesTable">
          <QuotesTable />
        </LayoutComposer.Entry>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "Quotes",
  icon: DocumentText,
})

export const handle = {
  breadcrumb: () => "Quotes",
}

export default QuotesPage
