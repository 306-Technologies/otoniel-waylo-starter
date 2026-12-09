import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { SectionRow } from "@medusajs/dashboard/components"
import type { AdminOrder, DetailWidgetProps } from "@medusajs/framework/types"
import { Container, Heading, StatusBadge, Text } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { PAY_BY_INVOICE_PROVIDER_ID } from "../../credit/pay-by-invoice"
import { invoiceStatus } from "../features/company-widgets/invoice-status"
import { useOrderNetTerms } from "../features/company-widgets/queries"

const paidByInvoice = (order: AdminOrder) =>
  (order.payment_collections ?? []).some((collection) =>
    (collection.payments ?? []).some((payment) => payment.provider_id === PAY_BY_INVOICE_PROVIDER_ID),
  )

// Invoice orders are placed unpaid. Shows the buyer's PO number, the due date fixed by the company's net terms,
// and whether the invoice is paid. Capturing the payment is how the merchant marks it paid.
const OrderInvoiceWidget = ({ data }: DetailWidgetProps<AdminOrder>) => {
  const isInvoice = paidByInvoice(data)
  const { data: result, isLoading, isError } = useOrderNetTerms(data.id, isInvoice)

  if (!isInvoice) {
    return null
  }

  const terms = result?.net_terms_order ?? null
  const status = invoiceStatus(data, terms)
  const poNumber = typeof data.metadata?.po_number === "string" ? data.metadata.po_number.trim() : ""
  const unpaid = status.label !== "Paid" && status.label !== "Canceled"

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Invoice</Heading>
        {!isLoading && <StatusBadge color={status.color}>{status.label}</StatusBadge>}
      </div>
      <SectionRow title="PO number" value={poNumber || "None given"} />
      {isLoading ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Loading…
          </Text>
        </div>
      ) : isError ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            The due date couldn't be loaded.
          </Text>
        </div>
      ) : terms ? (
        <>
          <SectionRow title="Terms" value={`Net ${terms.terms_days}`} />
          <SectionRow
            title="Due"
            value={status.detail ? `${formatDateAndTime(terms.due_at)} (${status.detail})` : formatDateAndTime(terms.due_at)}
          />
        </>
      ) : null}
      {unpaid && !isLoading && (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Capture the payment on this order once the invoice is paid.
          </Text>
        </div>
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "order.details.side.after",
})

export default OrderInvoiceWidget
