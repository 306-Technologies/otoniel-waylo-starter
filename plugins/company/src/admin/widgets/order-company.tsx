import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { SectionRow } from "@medusajs/dashboard/components"
import type { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, Text } from "@medusajs/ui"
import { Link } from "react-router-dom"
import { useOrderCompany } from "../features/company-widgets/queries"

// Shows which company placed the order. Orders of a deleted company show no
// company: the link stays, but reads skip the deleted record.
const OrderCompanyWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const { data: result, isLoading, isError } = useOrderCompany(data.id)
  const company = result?.order.company

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">Company</Heading>
      </div>
      {isLoading ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Loading…
          </Text>
        </div>
      ) : isError ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            Couldn't load company.
          </Text>
        </div>
      ) : company ? (
        <SectionRow
          title="Company"
          value={
            <Link
              to={`/companies/${company.id}`}
              className="text-ui-fg-interactive hover:text-ui-fg-interactive-hover"
            >
              {company.name}
            </Link>
          }
        />
      ) : (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Not placed for a company.
          </Text>
        </div>
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "order.details.side.after",
})

export default OrderCompanyWidget
